import React, { useState, useEffect, useCallback } from 'react';
import { Play, TrendingUp, AlertTriangle, ShieldCheck, Gavel, Clock, ExternalLink } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getDashboardStats, startCrawler, getAssetThumbnailUrl } from '../services/api';
import { useToast } from '../components/Common/Toast';

interface DashboardStats {
  total_assets: number;
  total_detections: number;
  pending_detections: number;
  platforms_affected: string[];
  estimated_revenue_lost: number;
  recovered_revenue: number;
  dmca_actions: number;
  monthly_trend: Array<{ month: string; detections: number; recovered: number; revenue_lost: number }>;
  platform_breakdown: Array<{ platform: string; count: number; revenue_impact: number }>;
  top_stolen_assets: Array<{ name: string; asset_id: string; detections: number; revenue_lost: number }>;
  recent_detections: Array<{
    id: string; asset_name: string; asset_id: string; platform: string;
    similarity: number; match_type: string; status: string; url: string;
    estimated_views: number; estimated_revenue_lost: number; detected_at: string;
  }>;
}

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: '🎵 TikTok', instagram: '📸 Instagram', youtube: '▶️ YouTube',
  twitter: '🐦 Twitter', reddit: '🔗 Reddit', facebook: '📘 Facebook', telegram: '✈️ Telegram'
};

const CRAWL_STEPS = [
  'Initializing scan engine...', 'Scanning TikTok...', 'Scanning Instagram...',
  'Scanning YouTube...', 'Scanning Reddit...', 'Scanning Twitter...',
  'Analyzing fingerprints...', 'Computing similarity scores...'
];

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCrawling, setIsCrawling] = useState(false);
  const [crawlStep, setCrawlStep] = useState(0);
  const { showToast } = useToast();

  const fetchStats = useCallback(async () => {
    try {
      const res = await getDashboardStats();
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching stats', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const handleCrawl = async () => {
    setIsCrawling(true);
    setCrawlStep(0);

    // Cycle through crawl steps
    const stepInterval = setInterval(() => {
      setCrawlStep(prev => (prev + 1) % CRAWL_STEPS.length);
    }, 800);

    try {
      const res = await startCrawler();
      clearInterval(stepInterval);
      const count = res.data.new_detections || res.data.total_matches_found || 0;
      showToast('success', `🔍 Found ${count} new unauthorized copies across ${(res.data.platforms_scanned || []).length} platforms`);
      await fetchStats();
    } catch (err) {
      clearInterval(stepInterval);
      showToast('error', 'Crawl failed. Make sure you have assets uploaded first.');
    } finally {
      setIsCrawling(false);
    }
  };

  const timeAgo = (dateStr: string | null) => {
    if (!dateStr) return 'just now';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col gap-8 animate-fade-in">
        <div className="skeleton h-10 w-72 rounded-lg" />
        <div className="grid grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="skeleton h-32 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-2 gap-8">
          <div className="skeleton h-80 rounded-xl" />
          <div className="skeleton h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-8 animate-fade-in">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Organization Dashboard</h1>
          <p className="text-slate-400 mt-1">Welcome back, Demo Sports Org</p>
        </div>
        <button
          onClick={handleCrawl}
          disabled={isCrawling}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:from-blue-800 disabled:to-blue-700 px-6 py-3 rounded-xl font-semibold transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 disabled:shadow-none"
        >
          {isCrawling ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span className="min-w-[180px] text-left">{CRAWL_STEPS[crawlStep]}</span>
            </>
          ) : (
            <>
              <Play size={18} fill="currentColor" />
              Start Live Crawler
            </>
          )}
        </button>
      </header>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<ShieldCheck className="text-emerald-400" />}
          label="Protected Assets"
          value={String(stats?.total_assets || 0)}
          subLabel={`${stats?.total_assets || 0} registered`}
          gradient="from-emerald-500/10 to-emerald-500/5"
          borderColor="border-emerald-500/20"
        />
        <StatCard
          icon={<AlertTriangle className="text-amber-400" />}
          label="Active Detections"
          value={String(stats?.total_detections || 0)}
          subLabel={`${stats?.pending_detections || 0} pending review`}
          gradient="from-amber-500/10 to-amber-500/5"
          borderColor="border-amber-500/20"
        />
        <StatCard
          icon={<TrendingUp className="text-blue-400" />}
          label="Recovered Revenue"
          value={`$${(stats?.recovered_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
          subLabel={`of $${(stats?.estimated_revenue_lost || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })} lost`}
          gradient="from-blue-500/10 to-blue-500/5"
          borderColor="border-blue-500/20"
        />
        <StatCard
          icon={<Gavel className="text-purple-400" />}
          label="DMCA Actions"
          value={String(stats?.dmca_actions || 0)}
          subLabel={`${stats?.platforms_affected?.length || 0} platforms affected`}
          gradient="from-purple-500/10 to-purple-500/5"
          borderColor="border-purple-500/20"
        />
      </div>

      {/* Charts + Recent Detections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Detections */}
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock size={18} className="text-slate-400" />
            Recent Detections
          </h2>
          {(stats?.recent_detections?.length || 0) > 0 ? (
            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto">
              {stats!.recent_detections.slice(0, 10).map(det => (
                <div key={det.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/50 border border-slate-700/30 hover:border-slate-600 transition-colors">
                  <img
                    src={getAssetThumbnailUrl(det.asset_id)}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover bg-slate-700"
                    onError={(e: any) => { e.target.style.display = 'none'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{det.asset_name}</p>
                    <p className="text-xs text-slate-500">{PLATFORM_LABELS[det.platform] || det.platform}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-bold ${det.similarity >= 0.9 ? 'text-red-400' : det.similarity >= 0.8 ? 'text-amber-400' : 'text-yellow-400'}`}>
                      {(det.similarity * 100).toFixed(0)}%
                    </span>
                    <p className="text-[10px] text-slate-500">{timeAgo(det.detected_at)}</p>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider ${
                    det.status === 'pending' ? 'bg-amber-500/15 text-amber-400' :
                    det.status === 'dmca_sent' ? 'bg-blue-500/15 text-blue-400' :
                    'bg-emerald-500/15 text-emerald-400'
                  }`}>
                    {det.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <AlertTriangle size={32} className="mx-auto mb-3 opacity-50" />
              <p>No detections yet. Upload assets and run the crawler.</p>
            </div>
          )}
        </div>

        {/* Revenue Impact */}
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
          <h2 className="text-lg font-semibold mb-4">Revenue Impact</h2>
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex justify-between items-center p-4 rounded-xl bg-red-500/5 border border-red-500/20">
              <span className="text-sm text-slate-300">Estimated Revenue Loss</span>
              <span className="text-xl font-bold text-red-400">
                ${(stats?.estimated_revenue_lost || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div className="flex justify-between items-center p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <span className="text-sm text-slate-300">Verified Recoveries</span>
              <span className="text-xl font-bold text-emerald-400">
                ${(stats?.recovered_revenue || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          {/* Monthly Trend Mini Chart */}
          {(stats?.monthly_trend?.length || 0) > 0 && (
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats!.monthly_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="detections" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name="Detections" />
                  <Line type="monotone" dataKey="recovered" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Recovered ($)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Platform Breakdown */}
      {(stats?.platform_breakdown?.length || 0) > 0 && (
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
          <h2 className="text-lg font-semibold mb-4">Platform Breakdown</h2>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats!.platform_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="platform" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend />
                <Bar dataKey="count" fill="#3b82f6" name="Detections" radius={[6, 6, 0, 0]} />
                <Bar dataKey="revenue_impact" fill="#ef4444" name="Revenue Impact ($)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subLabel: string;
  gradient: string;
  borderColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, subLabel, gradient, borderColor }) => (
  <div className={`bg-gradient-to-br ${gradient} p-6 rounded-2xl border ${borderColor} backdrop-blur-sm flex flex-col gap-4 hover:scale-[1.02] transition-transform duration-200`}>
    <div className="flex items-center gap-3">
      {icon}
      <span className="text-slate-400 text-sm font-medium">{label}</span>
    </div>
    <div className="flex flex-col">
      <span className="text-3xl font-bold">{value}</span>
      <span className="text-slate-500 text-xs mt-1">{subLabel}</span>
    </div>
  </div>
);

export default Dashboard;
