import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, RotateCcw } from 'lucide-react';
import { useToast } from '../components/Common/Toast';

const SettingsPage: React.FC = () => {
  const [threshold, setThreshold] = useState(70);
  const [includeNearMatches, setIncludeNearMatches] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    // Load from localStorage
    const saved = localStorage.getItem('ss_threshold');
    if (saved) setThreshold(Math.max(70, Math.round(parseFloat(saved) * 100)));

    const nearMatch = localStorage.getItem('ss_near_matches');
    if (nearMatch !== null) setIncludeNearMatches(nearMatch === 'true');
  }, []);

  const saveSettings = () => {
    localStorage.setItem('ss_threshold', (threshold / 100).toString());
    localStorage.setItem('ss_near_matches', includeNearMatches.toString());
    showToast('success', 'Settings saved successfully');
  };

  const resetDefaults = () => {
    setThreshold(70);
    setIncludeNearMatches(true);
    localStorage.setItem('ss_threshold', '0.70');
    localStorage.setItem('ss_near_matches', 'true');
    showToast('info', 'Settings reset to defaults');
  };

  const getThresholdLabel = (val: number) => {
    if (val >= 95) return 'Exact copies only';
    if (val >= 85) return 'Near-identical matches';
    if (val >= 75) return 'Modified versions included';
    if (val >= 70) return 'Suspicious matches included';
    return 'Very broad matching';
  };

  const getThresholdColor = (val: number) => {
    if (val >= 90) return 'text-red-400';
    if (val >= 80) return 'text-amber-400';
    if (val >= 70) return 'text-blue-400';
    return 'text-emerald-400';
  };

  return (
    <div className="p-8 flex flex-col gap-8 animate-fade-in max-w-3xl">
      <header className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
          <SettingsIcon size={20} className="text-slate-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-slate-400 mt-1">Configure your detection preferences</p>
        </div>
      </header>

      {/* Detection Threshold */}
      <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50">
        <h2 className="text-lg font-semibold mb-6">Detection Sensitivity</h2>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <label className="text-sm text-slate-300">Similarity Threshold</label>
            <span className={`text-2xl font-bold ${getThresholdColor(threshold)}`}>{threshold}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={99}
            value={threshold}
            onChange={e => setThreshold(Number(e.target.value))}
            className="w-full accent-blue-500 h-2"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-2">
            <span>50% (Broad)</span>
            <span>70% (Default)</span>
            <span>99% (Strict)</span>
          </div>
          <p className="text-sm text-slate-400 mt-3 bg-slate-900/50 p-3 rounded-xl border border-slate-700/30">
            📊 {getThresholdLabel(threshold)}
          </p>
        </div>

        {/* Visual threshold preview */}
        <div className="bg-slate-900 rounded-xl p-4 mb-6">
          <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider font-bold">What will be detected at {threshold}%:</p>
          <div className="flex flex-col gap-2">
            {[
              { label: 'Exact Copies', range: '95-100%', active: threshold <= 95 },
              { label: 'Near-Identical', range: '85-94%', active: threshold <= 85 },
              { label: 'Modified Versions', range: '75-84%', active: threshold <= 75 },
              { label: 'Suspicious Matches', range: '70-74%', active: threshold <= 70 },
              { label: 'Possible Derivatives', range: '50-69%', active: threshold <= 50 },
            ].map((tier, idx) => (
              <div key={idx} className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                tier.active ? 'bg-blue-500/10 border border-blue-500/20' : 'border border-transparent opacity-40'
              }`}>
                <div className={`w-2 h-2 rounded-full ${tier.active ? 'bg-blue-400' : 'bg-slate-600'}`} />
                <span className={`text-sm ${tier.active ? 'text-slate-200' : 'text-slate-500'}`}>{tier.label}</span>
                <span className="text-xs text-slate-500 ml-auto">{tier.range}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Near-matches toggle */}
        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-700/30">
          <div>
            <p className="text-sm font-medium">Include near-matches in alerts</p>
            <p className="text-xs text-slate-500 mt-1">Show detections with lower confidence in notifications</p>
          </div>
          <button
            onClick={() => setIncludeNearMatches(!includeNearMatches)}
            className={`relative w-12 h-6 rounded-full transition-colors ${
              includeNearMatches ? 'bg-blue-500' : 'bg-slate-600'
            }`}
          >
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${
              includeNearMatches ? 'translate-x-6' : 'translate-x-0.5'
            }`} />
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={saveSettings}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-xl font-semibold transition-colors shadow-lg shadow-blue-500/20"
        >
          <Save size={18} />
          Save Settings
        </button>
        <button
          onClick={resetDefaults}
          className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-colors border border-slate-700 hover:bg-slate-800"
        >
          <RotateCcw size={18} />
          Reset to Defaults
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
