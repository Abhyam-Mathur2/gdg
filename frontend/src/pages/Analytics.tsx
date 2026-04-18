import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { TrendingUp, DollarSign, Clock, Percent, Calculator } from 'lucide-react';
import { getDashboardStats } from '../services/api';

interface DashboardStats {
  total_assets: number;
  total_detections: number;
  estimated_revenue_lost: number;
  recovered_revenue: number;
  monthly_trend: Array<{ month: string; detections: number; recovered: number; revenue_lost: number }>;
  platform_breakdown: Array<{ platform: string; count: number; revenue_impact: number }>;
  top_stolen_assets: Array<{ name: string; asset_id: string; detections: number; revenue_lost: number }>;
}

const Analytics: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [monthlyUploads, setMonthlyUploads] = useState(50);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getDashboardStats();
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const totalRecovery = stats?.recovered_revenue || 0;
  const totalLoss = stats?.estimated_revenue_lost || 0;
  const detectionRate = stats && stats.total_assets > 0
    ? ((stats.total_detections / Math.max(stats.total_assets, 1)) * 100).toFixed(0)
    : '0';
  const avgRemovalDays = 3.2; // static for demo

  // ROI calculation
  const annualUploads = monthlyUploads * 12;
  const avgDetectionsPerAsset = stats && stats.total_assets > 0
    ? stats.total_detections / stats.total_assets
    : 2.5;
  const avgRevenuePerDetection = stats && stats.total_detections > 0
    ? totalLoss / stats.total_detections
    : 150;
  const estimatedAnnualRecovery = annualUploads * avgDetectionsPerAsset * avgRevenuePerDetection * 0.3;

  if (loading) {
    return (
      <div className="p-8 flex flex-col gap-8 animate-fade-in">
        <div className="skeleton h-10 w-72 rounded-lg" />
        <div className="grid grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="skeleton h-28 rounded-xl" />)}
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
      <header>
        <h1 className="text-3xl font-bold">Revenue Analytics</h1>
        <p className="text-slate-400 mt-1">Track the financial impact of your IP protection strategy</p>
      </header>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          icon={<DollarSign className="text-emerald-400" />}
          label="Total Recovery"
          value={`$${totalRecovery.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          gradient="from-emerald-500/10 to-emerald-500/5"
          border="border-emerald-500/20"
        />
        <MetricCard
          icon={<TrendingUp className="text-red-400" />}
          label="Total Loss Detected"
          value={`$${totalLoss.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          gradient="from-red-500/10 to-red-500/5"
          border="border-red-500/20"
        />
        <MetricCard
          icon={<Percent className="text-blue-400" />}
          label="Detection Rate"
          value={`${detectionRate}%`}
          gradient="from-blue-500/10 to-blue-500/5"
          border="border-blue-500/20"
        />
        <MetricCard
          icon={<Clock className="text-amber-400" />}
          label="Avg. Time to Removal"
          value={`${avgRemovalDays} days`}
          gradient="from-amber-500/10 to-amber-500/5"
          border="border-amber-500/20"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue Recovery Trend */}
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 h-[400px]">
          <h2 className="text-lg font-semibold mb-4">Revenue Recovery Trend</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={stats?.monthly_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '12px' }}
              />
              <Legend />
              <Line type="monotone" dataKey="revenue_lost" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Revenue Lost ($)" />
              <Line type="monotone" dataKey="recovered" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Recovered ($)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Platform Breakdown */}
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 h-[400px]">
          <h2 className="text-lg font-semibold mb-4">Loss vs Recovery (by Platform)</h2>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={stats?.platform_breakdown || []}>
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

      {/* Top Stolen Assets */}
      {(stats?.top_stolen_assets?.length || 0) > 0 && (
        <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50">
          <h2 className="text-lg font-semibold mb-4">Top Stolen Content</h2>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left p-3 text-xs font-semibold text-slate-400 uppercase">Asset</th>
                <th className="text-left p-3 text-xs font-semibold text-slate-400 uppercase">Detections</th>
                <th className="text-left p-3 text-xs font-semibold text-slate-400 uppercase">Revenue Lost</th>
                <th className="text-left p-3 text-xs font-semibold text-slate-400 uppercase">Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {stats!.top_stolen_assets.map((asset, idx) => (
                <tr key={idx} className="hover:bg-slate-700/10 transition-colors">
                  <td className="p-3 font-medium text-sm">{asset.name}</td>
                  <td className="p-3 text-sm">
                    <span className="bg-red-500/15 text-red-400 px-2 py-1 rounded-full text-xs font-bold">
                      {asset.detections}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-red-400 font-medium">${asset.revenue_lost.toLocaleString()}</td>
                  <td className="p-3">
                    <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-400 rounded-full"
                        style={{ width: `${Math.min((asset.revenue_lost / (totalLoss || 1)) * 100, 100)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ROI Calculator */}
      <div className="bg-gradient-to-br from-blue-500/5 to-purple-500/5 p-8 rounded-2xl border border-blue-500/20">
        <div className="flex items-center gap-3 mb-6">
          <Calculator size={24} className="text-blue-400" />
          <h2 className="text-lg font-semibold">ROI Calculator</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div>
            <label className="text-sm text-slate-400 block mb-2">Monthly Uploads</label>
            <input
              type="range"
              min={5}
              max={500}
              value={monthlyUploads}
              onChange={e => setMonthlyUploads(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>5</span>
              <span className="text-blue-400 font-bold">{monthlyUploads}</span>
              <span>500</span>
            </div>
          </div>

          <div className="text-center">
            <span className="text-slate-500 text-sm">Estimated Annual Recovery</span>
            <div className="text-4xl font-extrabold text-gradient mt-2">
              ${estimatedAnnualRecovery.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="bg-slate-900/50 p-4 rounded-xl text-sm flex flex-col gap-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Annual uploads:</span>
              <span>{annualUploads}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Est. detections:</span>
              <span>{Math.round(annualUploads * avgDetectionsPerAsset)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Avg per detection:</span>
              <span>${avgRevenuePerDetection.toFixed(0)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-700 pt-2 mt-1">
              <span className="text-slate-400">Recovery rate:</span>
              <span className="text-emerald-400 font-bold">30%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Total Recovery Banner */}
      <div className="bg-slate-800/50 p-8 rounded-2xl border border-slate-700/50 flex flex-col md:flex-row gap-8 items-center justify-between">
        <div className="flex flex-col gap-2">
          <h3 className="text-2xl font-bold">Total Estimated Recovery</h3>
          <p className="text-slate-400">Total amount reclaimed from unauthorized usage since deployment</p>
        </div>
        <div className="text-5xl font-extrabold text-gradient">
          ${totalRecovery.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>
    </div>
  );
};

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  gradient: string;
  border: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ icon, label, value, gradient, border }) => (
  <div className={`bg-gradient-to-br ${gradient} p-5 rounded-2xl border ${border} flex flex-col gap-3`}>
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-slate-400 text-xs font-medium">{label}</span>
    </div>
    <span className="text-2xl font-bold">{value}</span>
  </div>
);

export default Analytics;
