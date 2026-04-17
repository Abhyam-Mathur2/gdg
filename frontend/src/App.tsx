import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Shield, LayoutDashboard, Upload, Search, BarChart3, Users, Settings } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import Detections from './pages/Detections';
import Analytics from './pages/Analytics';

const App: React.FC = () => {
  return (
    <Router>
      <div className="flex h-screen bg-slate-900 text-slate-100 font-sans">
        {/* Sidebar */}
        <aside className="w-64 border-r border-slate-800 p-6 flex flex-col gap-8">
          <div className="flex items-center gap-3 text-xl font-bold text-blue-400">
            <Shield size={32} />
            <span>SportShield AI</span>
          </div>
          
          <nav className="flex flex-col gap-2">
            <SidebarItem to="/" icon={<LayoutDashboard size={20} />} label="Dashboard" />
            <SidebarItem to="/assets" icon={<Upload size={20} />} label="My Assets" />
            <SidebarItem to="/detections" icon={<Search size={20} />} label="Detections" />
            <SidebarItem to="/analytics" icon={<BarChart3 size={20} />} label="Analytics" />
            <SidebarItem to="/community" icon={<Users size={20} />} label="Community" />
          </nav>

          <div className="mt-auto border-t border-slate-800 pt-4">
            <SidebarItem to="/settings" icon={<Settings size={20} />} label="Settings" />
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/detections" element={<Detections />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

const SidebarItem = ({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) => (
  <Link to={to} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white">
    {icon}
    <span>{label}</span>
  </Link>
);

export default App;
