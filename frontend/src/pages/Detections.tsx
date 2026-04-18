import React, { useState, useEffect, useCallback } from 'react';
import { ExternalLink, FileText, Download, CheckCircle, XCircle, Filter, ChevronDown } from 'lucide-react';
import { listDetections, generateDMCA, getDMCAPdfUrl, updateDetectionStatus, getAssetThumbnailUrl } from '../services/api';
import { useToast } from '../components/Common/Toast';

interface DetectionData {
  id: string;
  asset_id: string;
  asset_name: string;
  match_url: string;
  platform: string;
  similarity_score: number;
  match_type: string;
  status: string;
  estimated_views: number;
  estimated_revenue_lost: number;
  detected_at: string;
  thumbnail_url: string;
}

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: 'bg-pink-500/15 text-pink-400 border-pink-500/20',
  instagram: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  youtube: 'bg-red-500/15 text-red-400 border-red-500/20',
  twitter: 'bg-sky-500/15 text-sky-400 border-sky-500/20',
  reddit: 'bg-orange-500/15 text-orange-400 border-orange-500/20',
  facebook: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  telegram: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
};

const STATUS_CONFIG: Record<string, { label: string; color: string; next: string | null }> = {
  pending: { label: 'Pending', color: 'bg-amber-500/15 text-amber-400', next: 'dmca_sent' },
  dmca_sent: { label: 'DMCA Sent', color: 'bg-blue-500/15 text-blue-400', next: 'removal_verified' },
  removal_verified: { label: 'Verified', color: 'bg-emerald-500/15 text-emerald-400', next: null },
  allowlisted: { label: 'Allowlisted', color: 'bg-slate-500/15 text-slate-400', next: null },
};

const Detections: React.FC = () => {
  const [detections, setDetections] = useState<DetectionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPlatform, setFilterPlatform] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [dmcaLetter, setDmcaLetter] = useState<string | null>(null);
  const [dmcaDetId, setDmcaDetId] = useState<string | null>(null);
  const { showToast } = useToast();

  const fetchDetections = useCallback(async () => {
    try {
      const params: any = {};
      if (filterPlatform) params.platform = filterPlatform;
      if (filterStatus) params.status = filterStatus;
      const res = await listDetections(params);
      setDetections(res.data);
    } catch (err) {
      console.error('Error fetching detections', err);
    } finally {
      setLoading(false);
    }
  }, [filterPlatform, filterStatus]);

  useEffect(() => { fetchDetections(); }, [fetchDetections]);

  const handleDMCA = async (detId: string) => {
    try {
      const res = await generateDMCA(detId);
      setDmcaLetter(res.data.dmca_letter);
      setDmcaDetId(detId);
      await fetchDetections();
    } catch {
      showToast('error', 'Failed to generate DMCA');
    }
  };

  const handleStatusAdvance = async (det: DetectionData) => {
    const config = STATUS_CONFIG[det.status];
    if (!config?.next) return;

    try {
      await updateDetectionStatus(det.id, config.next);
      showToast('success', `Status updated to ${STATUS_CONFIG[config.next]?.label || config.next}`);
      await fetchDetections();
    } catch {
      showToast('error', 'Failed to update status');
    }
  };

  const handleAllowlist = async (detId: string) => {
    try {
      await updateDetectionStatus(detId, 'allowlisted');
      showToast('info', 'Marked as allowlisted');
      await fetchDetections();
    } catch {
      showToast('error', 'Failed to update');
    }
  };

  const handleBulkDMCA = async () => {
    let count = 0;
    for (const id of selectedIds) {
      try {
        await generateDMCA(id);
        count++;
      } catch { /* continue */ }
    }
    showToast('success', `Generated ${count} DMCA notices`);
    setSelectedIds(new Set());
    await fetchDetections();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === detections.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(detections.map(d => d.id)));
    }
  };

  const copyToClipboard = () => {
    if (dmcaLetter) {
      navigator.clipboard.writeText(dmcaLetter);
      showToast('success', 'Copied to clipboard');
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col gap-8 animate-fade-in">
        <div className="skeleton h-10 w-72 rounded-lg" />
        <div className="skeleton h-12 w-full rounded-xl" />
        {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-6 animate-fade-in">
      <header>
        <h1 className="text-3xl font-bold">Unauthorized Detections</h1>
        <p className="text-slate-400 mt-1">Review and take action on flagged content across the internet</p>
      </header>

      {/* Filter Bar */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Filter size={16} />
          Filters:
        </div>

        <select
          value={filterPlatform}
          onChange={e => setFilterPlatform(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-300 focus:border-blue-500 outline-none"
        >
          <option value="">All Platforms</option>
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
          <option value="youtube">YouTube</option>
          <option value="twitter">Twitter</option>
          <option value="reddit">Reddit</option>
          <option value="facebook">Facebook</option>
          <option value="telegram">Telegram</option>
        </select>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-300 focus:border-blue-500 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="dmca_sent">DMCA Sent</option>
          <option value="removal_verified">Verified</option>
          <option value="allowlisted">Allowlisted</option>
        </select>

        <span className="text-sm text-slate-500">{detections.length} results</span>

        {selectedIds.size > 0 && (
          <button
            onClick={handleBulkDMCA}
            className="ml-auto bg-red-500/15 text-red-400 hover:bg-red-500/25 px-4 py-2 rounded-xl text-sm font-semibold border border-red-500/20 transition-colors"
          >
            Generate Bulk DMCA ({selectedIds.size})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-slate-800/50 rounded-2xl border border-slate-700/50 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-900/50 border-b border-slate-700/50">
            <tr>
              <th className="p-4 w-10">
                <input
                  type="checkbox"
                  checked={selectedIds.size === detections.length && detections.length > 0}
                  onChange={selectAll}
                  className="rounded border-slate-600 bg-slate-800"
                />
              </th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Asset</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Platform</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Similarity</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Match Type</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Views</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Revenue</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
              <th className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/30">
            {detections.map(det => {
              const statusConf = STATUS_CONFIG[det.status] || STATUS_CONFIG.pending;
              return (
                <tr key={det.id} className="hover:bg-slate-700/10 transition-colors">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(det.id)}
                      onChange={() => toggleSelect(det.id)}
                      className="rounded border-slate-600 bg-slate-800"
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={getAssetThumbnailUrl(det.asset_id)}
                        alt=""
                        className="w-9 h-9 rounded-lg object-cover bg-slate-700"
                        onError={(e: any) => { e.target.style.display = 'none'; }}
                      />
                      <span className="font-medium text-sm truncate max-w-[150px]">{det.asset_name}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                      PLATFORM_COLORS[det.platform] || 'bg-slate-500/15 text-slate-400 border-slate-500/20'
                    }`}>
                      {det.platform}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            det.similarity_score >= 0.95 ? 'bg-red-400' :
                            det.similarity_score >= 0.85 ? 'bg-amber-400' :
                            det.similarity_score >= 0.75 ? 'bg-yellow-400' : 'bg-blue-400'
                          }`}
                          style={{ width: `${det.similarity_score * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(det.similarity_score * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
                      det.match_type === 'Exact Copy' ? 'bg-red-500/15 text-red-400' :
                      det.match_type === 'Near-Identical' ? 'bg-amber-500/15 text-amber-400' :
                      det.match_type === 'Modified Version' ? 'bg-yellow-500/15 text-yellow-400' :
                      'bg-blue-500/15 text-blue-400'
                    }`}>
                      {det.match_type}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-300">
                    {det.estimated_views > 0 ? det.estimated_views.toLocaleString() : '-'}
                  </td>
                  <td className="p-4 text-sm text-red-400 font-medium">
                    {det.estimated_revenue_lost > 0 ? `$${det.estimated_revenue_lost.toLocaleString()}` : '-'}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => handleStatusAdvance(det)}
                      className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full cursor-pointer transition-colors ${statusConf.color}`}
                      title={statusConf.next ? `Click to advance to ${STATUS_CONFIG[statusConf.next]?.label}` : 'Final status'}
                    >
                      {statusConf.label} {statusConf.next && <ChevronDown size={10} className="inline" />}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-1">
                      <a href={det.match_url} target="_blank" rel="noreferrer" className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title="View Source">
                        <ExternalLink size={15} />
                      </a>
                      <button onClick={() => handleDMCA(det.id)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-blue-400" title="Generate DMCA">
                        <FileText size={15} />
                      </button>
                      <button onClick={() => handleAllowlist(det.id)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-emerald-400" title="Mark Allowlisted">
                        <CheckCircle size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {detections.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="text-lg">No detections found</p>
            <p className="text-sm mt-2">Upload assets and run the crawler to start detecting unauthorized usage</p>
          </div>
        )}
      </div>

      {/* DMCA Modal */}
      {dmcaLetter && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8 z-50" onClick={() => { setDmcaLetter(null); setDmcaDetId(null); }}>
          <div className="bg-slate-800 p-8 rounded-2xl max-w-2xl w-full border border-slate-700 flex flex-col gap-6 max-h-[80vh]" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold">📋 DMCA Takedown Notice</h2>
            <div className="bg-slate-900 p-6 rounded-xl overflow-auto font-mono text-xs border border-slate-700 whitespace-pre-wrap flex-1">
              {dmcaLetter}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => { setDmcaLetter(null); setDmcaDetId(null); }} className="px-5 py-2 rounded-xl hover:bg-slate-700 transition-colors border border-slate-700">Close</button>
              <button onClick={copyToClipboard} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl font-semibold transition-colors">
                Copy to Clipboard
              </button>
              {dmcaDetId && (
                <a href={getDMCAPdfUrl(dmcaDetId)} target="_blank" rel="noreferrer" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold transition-colors inline-flex items-center gap-2">
                  <Download size={16} /> Download PDF
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Detections;
