import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, File, Trash2, ExternalLink } from 'lucide-react';

interface Asset {
  id: string;
  name: string;
  phash: string;
}

const Assets: React.FC = () => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/assets/');
      setAssets(response.data);
    } catch (error) {
      console.error("Error fetching assets", error);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', e.target.files[0]);
    
    try {
      await axios.post('http://localhost:8000/api/assets/upload', formData);
      fetchAssets();
    } catch (error) {
      console.error("Error uploading asset", error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Protected Assets</h1>
          <p className="text-slate-400">Manage your original sports media content</p>
        </div>
        <label className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-colors">
          <Upload size={18} />
          {isUploading ? "Uploading..." : "Upload New Asset"}
          <input type="file" className="hidden" onChange={handleUpload} disabled={isUploading} />
        </label>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {assets.map((asset: Asset) => (
          <div key={asset.id} className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 flex flex-col h-full group">
            <div className="aspect-video bg-slate-900 flex items-center justify-center text-slate-700 group-hover:text-blue-500 transition-colors">
              <File size={48} />
            </div>
            <div className="p-4 flex flex-col gap-2 flex-1">
              <span className="font-semibold truncate" title={asset.name}>{asset.name}</span>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-500 uppercase tracking-wider font-bold">pHash Signature</span>
                <code className="text-xs bg-slate-900 p-2 rounded text-blue-400 block truncate">{asset.phash}</code>
              </div>
            </div>
            <div className="p-4 border-t border-slate-700 flex justify-between items-center bg-slate-800/50">
              <button className="text-slate-400 hover:text-white transition-colors">
                <ExternalLink size={18} />
              </button>
              <button className="text-slate-400 hover:text-red-400 transition-colors">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {assets.length === 0 && (
          <div className="col-span-full py-20 text-center bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-700">
            <p className="text-slate-500">No assets uploaded yet. Start by uploading your original content.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Assets;
