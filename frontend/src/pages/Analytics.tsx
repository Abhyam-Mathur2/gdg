import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface ChartData {
  name: string;
  loss: number;
  recovered: number;
}

const data: ChartData[] = [
  { name: 'Jan', loss: 4000, recovered: 2400 },
  { name: 'Feb', loss: 3000, recovered: 1398 },
  { name: 'Mar', loss: 2000, recovered: 9800 },
  { name: 'Apr', loss: 2780, recovered: 3908 },
  { name: 'May', loss: 1890, recovered: 4800 },
  { name: 'Jun', loss: 2390, recovered: 3800 },
];

const platformData: ChartData[] = [
  { name: 'TikTok', loss: 12000, recovered: 4000 },
  { name: 'Instagram', loss: 8000, recovered: 3500 },
  { name: 'YouTube', loss: 15000, recovered: 12000 },
  { name: 'Twitter', loss: 5000, recovered: 1000 },
  { name: 'Reddit', loss: 3000, recovered: 500 },
];

const Analytics: React.FC = () => {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold">Revenue Analytics</h1>
        <p className="text-slate-400">Track the financial impact of your IP protection strategy</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 h-[400px]">
          <h2 className="text-xl font-semibold mb-6">Revenue Recovery Trend</h2>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                itemStyle={{ color: '#60a5fa' }}
              />
              <Line type="monotone" dataKey="recovered" stroke="#3b82f6" strokeWidth={3} dot={{ r: 6 }} activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 h-[400px]">
          <h2 className="text-xl font-semibold mb-6">Loss vs Recovery (by Platform)</h2>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={platformData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              />
              <Bar dataKey="loss" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Bar dataKey="recovered" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 flex flex-col md:flex-row gap-8 items-center justify-between">
        <div className="flex flex-col gap-2">
          <h3 className="text-2xl font-bold">Total Estimated Recovery</h3>
          <p className="text-slate-400">Total amount reclaimed from unauthorized usage since deployment</p>
        </div>
        <div className="text-5xl font-extrabold text-blue-500">
          $47,230.00
        </div>
      </div>
    </div>
  );
};

export default Analytics;
