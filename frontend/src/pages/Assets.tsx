import React, { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, RefreshCw, Eye, Image as ImageIcon, CheckCircle, Loader2, Shield, Download } from 'lucide-react';
import { listAssets, uploadAsset, deleteAsset, rescanAsset, getAssetThumbnailUrl, getAssetCertificateUrl } from '../services/api';
import { useToast } from '../components/Common/Toast';

interface AssetData {
  id: string;
  file_name: string;
  phash: string;
  dhash: string;
  ahash: string;
  uploaded_at: string;
  detection_count: number;
  thumbnail_url: string;
  file_size: number;
  sift_keypoints_count: number;
}

interface UploadProgress {
  file: File;
  status: 'queued' | 'hashing' | 'sift' | 'histogram' | 'done' | 'error';
  phash?: string;
  error?: string;
}

const STATUS_LABELS: Record<string, string> = {
  queued: '⏳ Queued',
  hashing: '🔐 Generating pHash...',
  sift: '🔬 Extracting SIFT features...',
  histogram: '🎨 Computing color histogram...',
  done: '✅ Registered!',
  error: '❌ Failed',
};

const Assets: React.FC = () => {
  const [assets, setAssets] = useState<AssetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadQueue, setUploadQueue] = useState<UploadProgress[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<AssetData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const fetchAssets = async () => {
    try {
      const res = await listAssets();
      setAssets(res.data);
    } catch (err) {
      console.error('Error fetching assets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAssets(); }, []);

  const processUpload = async (files: File[]) => {
    const queue: UploadProgress[] = files.map(f => ({ file: f, status: 'queued' as const }));
    setUploadQueue(queue);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < queue.length; i++) {
      // Simulate progress steps
      setUploadQueue(prev => prev.map((p, idx) =>
        idx === i ? { ...p, status: 'hashing' } : p
      ));
      await delay(400);

      setUploadQueue(prev => prev.map((p, idx) =>
        idx === i ? { ...p, status: 'sift' } : p
      ));
      await delay(300);

      setUploadQueue(prev => prev.map((p, idx) =>
        idx === i ? { ...p, status: 'histogram' } : p
      ));

      try {
        const res = await uploadAsset(queue[i].file);
        setUploadQueue(prev => prev.map((p, idx) =>
          idx === i ? { ...p, status: 'done', phash: res.data.phash } : p
        ));
        successCount++;
      } catch (err: any) {
        const msg = err?.response?.data?.detail || 'Upload failed';
        setUploadQueue(prev => prev.map((p, idx) =>
          idx === i ? { ...p, status: 'error', error: msg } : p
        ));
        errorCount++;
      }
    }

    showToast(
      errorCount > 0 ? 'error' : 'success',
      `${successCount} of ${files.length} assets registered successfully${errorCount > 0 ? `. ${errorCount} failed.` : '!'}`
    );

    await fetchAssets();

    // Clear queue after delay
    setTimeout(() => setUploadQueue([]), 3000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) processUpload(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length > 0) processUpload(files);
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteAsset(id);
      showToast('success', `Deleted ${name}`);
      setAssets(prev => prev.filter(a => a.id !== id));
    } catch {
      showToast('error', 'Failed to delete asset');
    }
  };

  const handleRescan = async (id: string, name: string) => {
    try {
      const res = await rescanAsset(id);
      showToast('info', `Re-scan complete: ${res.data.matches_found || 0} matches found for ${name}`);
      await fetchAssets();
    } catch {
      showToast('error', 'Re-scan failed');
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col gap-8 animate-fade-in">
        <div className="skeleton h-10 w-72 rounded-lg" />
        <div className="grid grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="skeleton h-64 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-8 animate-fade-in">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Protected Assets</h1>
          <p className="text-slate-400 mt-1">Manage your original sports media content</p>
        </div>
        <label className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 px-6 py-3 rounded-xl font-semibold cursor-pointer transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40">
          <Upload size={18} />
          Upload Assets
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
          />
        </label>
      </header>

      {/* Upload Progress Table */}
      {uploadQueue.length > 0 && (
        <div className="bg-slate-800/50 rounded-2xl border border-slate-700/50 p-4 animate-fade-in">
          <h3 className="text-sm font-semibold mb-3 text-slate-300">Upload Progress</h3>
          <div className="flex flex-col gap-2">
            {uploadQueue.map((item, idx) => (
              <div key={idx} className="flex items-center gap-4 p-3 rounded-xl bg-slate-900/50 border border-slate-700/30">
                <span className="text-sm font-medium truncate flex-1">{item.file.name}</span>
                <span className={`text-xs font-medium ${item.status === 'done' ? 'text-emerald-400' : item.status === 'error' ? 'text-red-400' : 'text-blue-400'}`}>
                  {STATUS_LABELS[item.status]}
                </span>
                {item.phash && (
                  <code className="text-[10px] bg-slate-800 px-2 py-1 rounded text-blue-400 font-mono">
                    {item.phash.substring(0, 12)}...
                  </code>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drop Zone + Grid */}
      <div
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {assets.length === 0 && uploadQueue.length === 0 ? (
          <div className={`py-20 text-center rounded-2xl border-2 border-dashed transition-colors ${
            isDragging ? 'border-blue-500 bg-blue-500/5' : 'border-slate-700 bg-slate-800/30'
          }`}>
            <Upload size={48} className="mx-auto mb-4 text-slate-600" />
            <p className="text-slate-400 text-lg font-medium">Drop your images here or click Upload</p>
            <p className="text-slate-600 text-sm mt-2">Supports JPEG, PNG, WebP, GIF</p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 ${
            isDragging ? 'ring-2 ring-blue-500/50 rounded-2xl p-2' : ''
          }`}>
            {assets.map(asset => (
              <div key={asset.id} className="bg-slate-800/50 rounded-2xl overflow-hidden border border-slate-700/50 flex flex-col group hover:border-slate-600 transition-all hover:shadow-xl hover:shadow-blue-500/5">
                {/* Thumbnail */}
                <div className="aspect-video bg-slate-900 relative overflow-hidden">
                  <img
                    src={getAssetThumbnailUrl(asset.id)}
                    alt={asset.file_name}
                    className="w-full h-full object-cover"
                    onError={(e: any) => { e.target.style.display = 'none'; }}
                  />
                  <div className="absolute inset-0 bg-slate-900 flex items-center justify-center -z-10">
                    <ImageIcon size={32} className="text-slate-700" />
                  </div>

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      onClick={() => setSelectedAsset(asset)}
                      className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                      title="View Details"
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      onClick={() => handleRescan(asset.id, asset.file_name)}
                      className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                      title="Re-Scan"
                    >
                      <RefreshCw size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(asset.id, asset.file_name)}
                      className="p-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition-colors text-red-400"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Detection Badge */}
                  {asset.detection_count > 0 && (
                    <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                      {asset.detection_count} violation{asset.detection_count > 1 ? 's' : ''}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <span className="font-semibold truncate text-sm" title={asset.file_name}>{asset.file_name}</span>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">pHash Signature</span>
                    <code className="text-[11px] bg-slate-900/80 p-1.5 rounded text-blue-400 block truncate font-mono">
                      {asset.phash}
                    </code>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                    <span>{asset.sift_keypoints_count} SIFT keypoints</span>
                    <span>•</span>
                    <span>{asset.file_size ? `${(asset.file_size / 1024).toFixed(0)} KB` : ''}</span>
                  </div>
                </div>

                {/* Actions bar */}
                <div className="p-3 border-t border-slate-700/50 flex justify-between items-center bg-slate-800/30">
                  <a
                    href={getAssetCertificateUrl(asset.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-slate-400 hover:text-blue-400 transition-colors flex items-center gap-1"
                  >
                    <Shield size={12} />
                    Certificate
                  </a>
                  <a
                    href={getAssetCertificateUrl(asset.id)}
                    download
                    className="text-xs text-slate-400 hover:text-emerald-400 transition-colors flex items-center gap-1"
                  >
                    <Download size={12} />
                    PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Asset Detail Modal */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8 z-50" onClick={() => setSelectedAsset(null)}>
          <div className="bg-slate-800 p-8 rounded-2xl max-w-lg w-full border border-slate-700 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{selectedAsset.file_name}</h2>
            <img src={getAssetThumbnailUrl(selectedAsset.id)} alt="" className="w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-900 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">pHash</span>
                <code className="text-xs text-blue-400 font-mono">{selectedAsset.phash}</code>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">dHash</span>
                <code className="text-xs text-purple-400 font-mono">{selectedAsset.dhash}</code>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">aHash</span>
                <code className="text-xs text-emerald-400 font-mono">{selectedAsset.ahash}</code>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">SIFT Keypoints</span>
                <code className="text-xs text-amber-400">{selectedAsset.sift_keypoints_count}</code>
              </div>
            </div>
            <div className="flex gap-3 mt-2">
              <button onClick={() => setSelectedAsset(null)} className="flex-1 px-4 py-2 rounded-xl hover:bg-slate-700 transition-colors border border-slate-700">
                Close
              </button>
              <button onClick={() => { handleDelete(selectedAsset.id, selectedAsset.file_name); setSelectedAsset(null); }} className="px-4 py-2 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors border border-red-500/20">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export default Assets;
