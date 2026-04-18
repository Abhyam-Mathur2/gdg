import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Shield, LayoutDashboard, Upload, Search, BarChart3, Settings, Bell, Scan } from 'lucide-react';
import { ToastProvider } from './components/Common/Toast';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import Detections from './pages/Detections';
import Detect from './pages/Detect';
import Analytics from './pages/Analytics';
import SettingsPage from './pages/Settings';
import { useStore } from './store/useStore';

const App: React.FC = () => {
  return (
    <ToastProvider>
      <Router>
        <div className="flex h-screen bg-slate-900 text-slate-100 font-sans">
          <Sidebar />
          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/detections" element={<Detections />} />
              <Route path="/detect" element={<Detect />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </main>
        </div>
      </Router>
    </ToastProvider>
  );
};

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { pendingCount, fetchStats } = useStore();

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const navItems = [
    { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/assets', icon: <Upload size={20} />, label: 'My Assets' },
    { to: '/detect', icon: <Scan size={20} />, label: 'Detect' },
    { to: '/detections', icon: <Search size={20} />, label: 'Detections' },
    { to: '/analytics', icon: <BarChart3 size={20} />, label: 'Analytics' },
  ];

  return (
    <aside className="w-64 border-r border-slate-800 flex flex-col bg-slate-900/80 backdrop-blur-xl">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
          <Shield size={22} className="text-white" />
        </div>
        <div>
          <span className="text-lg font-bold text-gradient">SportShield</span>
          <span className="text-[10px] ml-1 px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded-full font-bold uppercase tracking-wider">AI</span>
        </div>
      </div>

      {/* Notification bell */}
      <div className="px-6 mb-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
          <Bell size={18} className="text-slate-400" />
          <span className="text-sm text-slate-400">Notifications</span>
          {pendingCount > 0 && (
            <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
              {pendingCount}
            </span>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 flex flex-col gap-1">
        {navItems.map(item => {
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                  ? 'bg-blue-500/15 text-blue-400 shadow-sm border border-blue-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white border border-transparent'
                }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.label === 'Detections' && pendingCount > 0 && (
                <span className="ml-auto bg-amber-500/20 text-amber-400 text-xs font-bold px-2 py-0.5 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-4 border-t border-slate-800">
        <Link
          to="/settings"
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
            ${location.pathname === '/settings'
              ? 'bg-blue-500/15 text-blue-400 border border-blue-500/20'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white border border-transparent'
            }`}
        >
          <Settings size={20} />
          <span>Settings</span>
        </Link>

        <div className="mt-4 p-3 rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/10">
          <p className="text-xs text-slate-500">SportShield AI v1.0</p>
          <p className="text-[10px] text-slate-600 mt-1">Enterprise IP Protection</p>
        </div>
      </div>
    </aside>
  );
};

export default App;
