import React, { useState, useRef } from 'react';
import { Upload, Search, CheckCircle, AlertTriangle, FileText, ArrowRight } from 'lucide-react';
import { detectAgainstDataset, getAssetThumbnailUrl, getHeatmapUrl, getDiffUrl, generateDMCA, getDMCAPdfUrl } from '../services/api';
import { useToast } from '../components/Common/Toast';

interface MatchResult {
  detection_id: string;
  asset_id: string;
  asset_name: string;
  similarity_score: number;
  phash_similarity: number;
  dhash_similarity: number;
  ahash_similarity: number;
  color_similarity: number;
  match_type: string;
  thumbnail_url: string;
}

interface DetectResponse {
  query_phash: string;
  query_dhash: string;
  query_ahash: string;
  total_assets_compared: number;
  matches_found: number;
  threshold_used: number;
  results: MatchResult[];
}

const STEPS = [
  'Generating perceptual fingerprint...',
  'Computing tri-hash signatures...',
  'Comparing against registered assets...',
  'Computing similarity scores...',
  'Analyzing color histograms...',
];

const Detect: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<DetectResponse | null>(null);
  const [dmcaLetter, setDmcaLetter] = useState<string | null>(null);
  const [dmcaDetId, setDmcaDetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const MIN_THRESHOLD = 0.70;
  const savedThreshold = parseFloat(localStorage.getItem('ss_threshold') || String(MIN_THRESHOLD));
  const threshold = Number.isFinite(savedThreshold) ? Math.max(savedThreshold, MIN_THRESHOLD) : MIN_THRESHOLD;

  const handleFile = (f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const handleDetect = async () => {
    if (!file) return;
    setLoading(true);
    setStep(0);
    setResult(null);

    const stepInterval = setInterval(() => {
      setStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }, 600);

    try {
      const res = await detectAgainstDataset(file, threshold);
      clearInterval(stepInterval);
      setResult(res.data);

      if (res.data.matches_found > 0) {
        showToast('error', `⚠️ Found ${res.data.matches_found} potential match${res.data.matches_found > 1 ? 'es' : ''}!`);
      } else {
        showToast('success', '✅ No unauthorized usage detected!');
      }
    } catch (err) {
      clearInterval(stepInterval);
      showToast('error', 'Detection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDMCA = async (detectionId: string) => {
    try {
      const res = await generateDMCA(detectionId);
      setDmcaLetter(res.data.dmca_letter);
      setDmcaDetId(detectionId);
    } catch {
      showToast('error', 'Failed to generate DMCA');
    }
  };

  const copyToClipboard = () => {
    if (dmcaLetter) {
      navigator.clipboard.writeText(dmcaLetter);
      showToast('success', 'DMCA letter copied to clipboard');
    }
  };

  return (
    <div className="p-8 flex flex-col gap-8 animate-fade-in">
      <header>
        <h1 className="text-3xl font-bold">Detect Unauthorized Usage</h1>
        <p className="text-slate-400 mt-1">Upload suspicious content to check against your protected library</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Upload Panel */}
        <div className="flex flex-col gap-6">
          <div
            className={`relative rounded-2xl border-2 border-dashed transition-all overflow-hidden ${
              preview ? 'border-blue-500/30 bg-slate-800/30' : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
            }`}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f && f.type.startsWith('image/')) handleFile(f);
            }}
          >
            {preview ? (
              <div className="p-4">
                <img src={preview} alt="Preview" className="w-full rounded-xl max-h-[400px] object-contain mx-auto" />
                <button
                  onClick={() => { setFile(null); setPreview(null); setResult(null); }}
                  className="mt-3 text-sm text-slate-400 hover:text-white transition-colors"
                >
                  × Remove and upload different image
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center py-20 cursor-pointer">
                <Upload size={48} className="text-slate-600 mb-4" />
                <p className="text-slate-300 font-medium text-lg">Upload Suspicious Content</p>
                <p className="text-slate-500 text-sm mt-2">Drop an image or click to browse</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </label>
            )}
          </div>

          {file && (
            <button
              onClick={handleDetect}
              disabled={loading}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:from-slate-700 disabled:to-slate-700 px-6 py-4 rounded-xl font-semibold transition-all shadow-lg shadow-blue-500/20 text-lg"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{STEPS[step]}</span>
                </>
              ) : (
                <>
                  <Search size={20} />
                  Run Detection Scan
                </>
              )}
            </button>
          )}

          {/* Heatmap for top match */}
          {result && result.results.length > 0 && result.results[0].detection_id && (
            <div className="bg-slate-800/50 rounded-2xl border border-slate-700/50 p-4">
              <h3 className="text-sm font-semibold mb-3 text-slate-300">🔬 Forensic Heatmap (Top Match)</h3>
              <img
                src={getHeatmapUrl(result.results[0].detection_id)}
                alt="Forensic Heatmap"
                className="w-full rounded-xl"
                onError={(e: any) => { e.target.style.display = 'none'; }}
              />
            </div>
          )}
        </div>

        {/* Right: Results Panel */}
        <div className="flex flex-col gap-6">
          {!result && !loading && (
            <div className="flex flex-col items-center justify-center h-full text-center py-20 bg-slate-800/30 rounded-2xl border border-slate-700/30">
              <Search size={48} className="text-slate-700 mb-4" />
              <p className="text-slate-500 text-lg">Upload an image and click scan</p>
              <p className="text-slate-600 text-sm mt-2">Results will appear here</p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center h-full py-20 bg-slate-800/30 rounded-2xl border border-slate-700/30">
              <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-6" />
              <p className="text-blue-400 font-medium animate-pulse">{STEPS[step]}</p>
              <p className="text-slate-600 text-sm mt-2">Comparing against {result?.total_assets_compared || '...'} registered assets</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Summary */}
              <div className={`p-6 rounded-2xl border ${
                result.matches_found > 0
                  ? 'bg-red-500/5 border-red-500/20'
                  : 'bg-emerald-500/5 border-emerald-500/20'
              }`}>
                {result.matches_found > 0 ? (
                  <div className="flex items-center gap-3">
                    <AlertTriangle size={24} className="text-red-400" />
                    <div>
                      <p className="font-bold text-red-400">⚠️ {result.matches_found} Potential Match{result.matches_found > 1 ? 'es' : ''} Found</p>
                      <p className="text-sm text-slate-400 mt-1">Compared against {result.total_assets_compared} registered assets (threshold: {(result.threshold_used * 100).toFixed(0)}%)</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <CheckCircle size={24} className="text-emerald-400" />
                    <div>
                      <p className="font-bold text-emerald-400">✅ No Unauthorized Usage Detected</p>
                      <p className="text-sm text-slate-400 mt-1">Compared against {result.total_assets_compared} registered assets</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Query fingerprints */}
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                <h3 className="text-sm font-semibold mb-3 text-slate-300">Uploaded Image Fingerprint</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-900 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">pHash</span>
                    <code className="text-[10px] text-blue-400 block mt-1 font-mono truncate">{result.query_phash}</code>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">dHash</span>
                    <code className="text-[10px] text-purple-400 block mt-1 font-mono truncate">{result.query_dhash}</code>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">aHash</span>
                    <code className="text-[10px] text-emerald-400 block mt-1 font-mono truncate">{result.query_ahash}</code>
                  </div>
                </div>
              </div>

              {/* Match Results */}
              {result.results.map((match, idx) => (
                <div key={idx} className="bg-slate-800/50 rounded-2xl border border-slate-700/50 overflow-hidden">
                  {/* Side-by-side comparison */}
                  <div className="grid grid-cols-2 gap-0">
                    <div className="p-4 border-r border-slate-700/30">
                      <p className="text-[10px] text-slate-500 uppercase font-bold mb-2">Uploaded Image</p>
                      {preview && <img src={preview} alt="Uploaded" className="w-full rounded-lg aspect-square object-cover" />}
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] text-slate-500 uppercase font-bold mb-2">Matched Asset</p>
                      <img
                        src={getAssetThumbnailUrl(match.asset_id)}
                        alt={match.asset_name}
                        className="w-full rounded-lg aspect-square object-cover"
                      />
                    </div>
                  </div>

                  {/* Similarity Score */}
                  <div className="flex items-center justify-center py-4 bg-slate-900/50">
                    <div className="text-center">
                      <div className={`text-4xl font-extrabold ${
                        match.similarity_score >= 0.95 ? 'text-red-400' :
                        match.similarity_score >= 0.85 ? 'text-amber-400' :
                        match.similarity_score >= 0.75 ? 'text-yellow-400' : 'text-blue-400'
                      }`}>
                        {(match.similarity_score * 100).toFixed(1)}%
                      </div>
                      <span className={`text-xs font-bold uppercase tracking-wider mt-1 inline-block px-3 py-1 rounded-full ${
                        match.match_type === 'Exact Copy' ? 'bg-red-500/15 text-red-400' :
                        match.match_type === 'Near-Identical' ? 'bg-amber-500/15 text-amber-400' :
                        match.match_type === 'Modified Version' ? 'bg-yellow-500/15 text-yellow-400' :
                        'bg-blue-500/15 text-blue-400'
                      }`}>
                        {match.match_type}
                      </span>
                    </div>
                  </div>

                  {/* Pixel Diff View */}
                  <div className="p-4 bg-slate-900/30 border-t border-slate-700/30">
                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-3">Pixel-Level Difference Map</p>
                    <img 
                      src={getDiffUrl(match.detection_id)} 
                      alt="Pixel Diff" 
                      className="w-full rounded-lg border border-slate-700/50"
                      onError={(e: any) => { e.target.style.display = 'none'; }}
                    />
                  </div>

                  {/* Details */}
                  <div className="p-4 border-t border-slate-700/30">
                    <p className="text-sm font-medium mb-2">{match.asset_name}</p>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <HashBar label="pHash" value={match.phash_similarity} color="text-blue-400" />
                      <HashBar label="dHash" value={match.dhash_similarity} color="text-purple-400" />
                      <HashBar label="aHash" value={match.ahash_similarity} color="text-emerald-400" />
                    </div>
                    <button
                      onClick={() => handleDMCA(match.detection_id)}
                      className="w-full flex items-center justify-center gap-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 p-3 rounded-xl transition-colors border border-red-500/20 font-medium text-sm"
                    >
                      <FileText size={16} />
                      Generate DMCA Takedown
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      {/* DMCA Modal */}
      {dmcaLetter && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8 z-50" onClick={() => { setDmcaLetter(null); setDmcaDetId(null); }}>
          <div className="bg-slate-800 p-8 rounded-2xl max-w-2xl w-full border border-slate-700 flex flex-col gap-6 max-h-[80vh]" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold">📋 Generated DMCA Takedown Notice</h2>
            <div className="bg-slate-900 p-6 rounded-xl overflow-auto font-mono text-xs border border-slate-700 whitespace-pre-wrap flex-1">
              {dmcaLetter}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => { setDmcaLetter(null); setDmcaDetId(null); }} className="px-5 py-2 rounded-xl hover:bg-slate-700 transition-colors border border-slate-700">Close</button>
              <button onClick={copyToClipboard} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl font-semibold transition-colors">Copy to Clipboard</button>
              {dmcaDetId && (
                <a
                  href={getDMCAPdfUrl(dmcaDetId)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold transition-colors inline-flex items-center gap-2"
                >
                  Download PDF
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const HashBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div>
    <div className="flex justify-between text-[10px] mb-1">
      <span className="text-slate-500">{label}</span>
      <span className={color}>{(value * 100).toFixed(0)}%</span>
    </div>
    <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${
        value >= 0.9 ? 'bg-red-400' : value >= 0.8 ? 'bg-amber-400' : 'bg-blue-400'
      }`} style={{ width: `${value * 100}%` }} />
    </div>
  </div>
);

export default Detect;
