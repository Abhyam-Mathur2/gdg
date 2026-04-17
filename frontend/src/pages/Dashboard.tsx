import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';

interface Stats {
  total_detections: number;
  recovered_revenue: number;
  estimated_revenue_lost: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isCrawling, setIsCrawling] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/analytics/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats", error);
    }
  };

  const startCrawl = async () => {
    setIsCrawling(true);
    try {
      await axios.post('http://localhost:8000/api/crawler/start');
      fetchStats();
    } catch (error) {
      console.error("Error starting crawl", error);
    } finally {
      setIsCrawling(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Organization Dashboard</h1>
          <p className="text-slate-400">Welcome back, Demo Sports Org</p>
        </div>
        <button 
          onClick={startCrawl}
          disabled={isCrawling}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 px-6 py-3 rounded-lg font-semibold transition-colors"
        >
          {isCrawling ? "Crawling..." : <><Play size={18} fill="currentColor" /> Start Live Crawler</>}
        </button>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={<ShieldCheck className="text-green-400" />} 
          label="Protected Assets" 
          value="124" 
          subLabel="+12 this month" 
        />
        <StatCard 
          icon={<AlertTriangle className="text-amber-400" />} 
          label="Active Detections" 
          value={stats?.total_detections?.toString() || "0"} 
          subLabel="Across 5 platforms" 
        />
        <StatCard 
          icon={<TrendingUp className="text-blue-400" />} 
          label="Recovered Revenue" 
          value={`$${stats?.recovered_revenue?.toLocaleString() || "0"}`} 
          subLabel="32% recovery rate" 
        />
        <StatCard 
          icon={<ShieldCheck className="text-purple-400" />} 
          label="Legal Actions" 
          value="45" 
          subLabel="3 pending review" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-semibold mb-4">Recent Detections</h2>
          <p className="text-slate-400 italic">No recent detections found. Run the crawler to start monitoring.</p>
        </div>
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-semibold mb-4">Revenue Impact</h2>
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center p-4 bg-slate-900 rounded-lg border border-slate-700">
              <span>Potential Revenue Loss</span>
              <span className="text-red-400 font-bold">${stats?.estimated_revenue_lost?.toLocaleString() || "0"}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-slate-900 rounded-lg border border-slate-700">
              <span>Verified Recoveries</span>
              <span className="text-green-400 font-bold">${stats?.recovered_revenue?.toLocaleString() || "0"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subLabel: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, subLabel }) => (
  <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 flex flex-col gap-4">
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
