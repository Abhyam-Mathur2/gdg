import React, { useState, useEffect } from 'react';
import { AlertCircle, ExternalLink, FileText, Send } from 'lucide-react';

interface Detection {
  id: string;
  asset_name: string;
  platform: string;
  similarity: number;
  url: string;
  status: string;
}

const Detections: React.FC = () => {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);

  useEffect(() => {
    fetchDetections();
  }, []);

  const fetchDetections = async () => {
    try {
      const mockDetections: Detection[] = [
        { id: '1', asset_name: 'SuperBowl_Highlight.mp4', platform: 'tiktok', similarity: 0.94, url: 'https://tiktok.com/v/123456', status: 'pending' },
        { id: '2', asset_name: 'NBA_Finals_Game7.jpg', platform: 'instagram', similarity: 0.88, url: 'https://instagram.com/p/abcdef', status: 'pending' },
        { id: '3', asset_name: 'Golfer_Swing_Angle.jpg', platform: 'reddit', similarity: 0.76, url: 'https://reddit.com/r/sports/comments/xyz', status: 'pending' },
      ];
      setDetections(mockDetections);
    } catch (error) {
      console.error("Error fetching detections", error);
    }
  };

  const generateDMCA = async (id: string) => {
    try {
      setSelectedLetter(`DMCA Copyright Infringement Notice for Detection #${id}\n\nThis is a generated legal notice based on forensic evidence of similarity...`);
    } catch (error) {
      console.error("Error generating DMCA", error);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold">Unauthorized Detections</h1>
        <p className="text-slate-400">Review and take action on flagged content across the internet</p>
      </header>

      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-900/50 border-b border-slate-700">
            <tr>
              <th className="p-4 font-semibold">Original Asset</th>
              <th className="p-4 font-semibold">Platform</th>
              <th className="p-4 font-semibold">Similarity</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {detections.map((det: Detection) => (
              <tr key={det.id} className="hover:bg-slate-700/30 transition-colors">
                <td className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-900 rounded flex items-center justify-center text-slate-500">
                    <AlertCircle size={20} />
                  </div>
                  <span className="font-medium">{det.asset_name}</span>
                </td>
                <td className="p-4">
                  <span className="capitalize px-3 py-1 bg-slate-900 rounded-full text-xs font-bold border border-slate-600">
                    {det.platform}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-900 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${det.similarity * 100}%` }}></div>
                    </div>
                    <span className="text-sm">{(det.similarity * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className="text-amber-400 text-sm font-medium">{det.status}</span>
                </td>
                <td className="p-4 text-right flex justify-end gap-2">
                  <a href={det.url} target="_blank" rel="noreferrer" className="p-2 hover:bg-slate-700 rounded transition-colors text-slate-400 hover:text-white" title="View Source">
                    <ExternalLink size={18} />
                  </a>
                  <button onClick={() => generateDMCA(det.id)} className="p-2 hover:bg-slate-700 rounded transition-colors text-slate-400 hover:text-blue-400" title="Generate DMCA">
                    <FileText size={18} />
                  </button>
                  <button className="p-2 hover:bg-slate-700 rounded transition-colors text-slate-400 hover:text-green-400" title="Send Takedown">
                    <Send size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedLetter && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-8 z-50">
          <div className="bg-slate-800 p-8 rounded-2xl max-w-2xl w-full border border-slate-700 flex flex-col gap-6 max-h-[80vh]">
            <h2 className="text-2xl font-bold">Generated DMCA Letter</h2>
            <div className="bg-slate-900 p-6 rounded-xl overflow-auto font-mono text-sm border border-slate-700 whitespace-pre-wrap">
              {selectedLetter}
            </div>
            <div className="flex justify-end gap-4 mt-auto">
              <button onClick={() => setSelectedLetter(null)} className="px-6 py-2 rounded-lg hover:bg-slate-700 transition-colors">Close</button>
              <button className="px-6 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold transition-colors">Copy & Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Detections;
