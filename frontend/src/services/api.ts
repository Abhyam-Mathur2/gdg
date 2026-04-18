import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Accept': 'application/json',
  }
});

// ─── Assets ────────────────────────────────────────────────────────────────
export const uploadAsset = (file: File, onProgress?: (pct: number) => void) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/api/assets/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
    }
  });
};

export const listAssets = () => api.get('/api/assets/');
export const getAsset = (id: string) => api.get(`/api/assets/${id}`);
export const deleteAsset = (id: string) => api.delete(`/api/assets/${id}`);
export const rescanAsset = (id: string) => api.post(`/api/assets/${id}/re-scan`);
export const getAssetThumbnailUrl = (id: string) => `${API_URL}/api/assets/${id}/thumbnail`;
export const getAssetCertificateUrl = (id: string) => `${API_URL}/api/assets/${id}/certificate`;

// ─── Detection ─────────────────────────────────────────────────────────────
export const detectAgainstDataset = (file: File, threshold?: number) => {
  const formData = new FormData();
  formData.append('file', file);
  const params = threshold ? { threshold } : {};
  return api.post('/api/detect/against-dataset', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    params
  });
};

export const listDetections = (filters?: {
  platform?: string;
  status?: string;
  min_similarity?: number;
  max_similarity?: number;
}) => api.get('/api/detect/', { params: filters });

export const updateDetectionStatus = (id: string, status: string) =>
  api.patch(`/api/detect/${id}/status`, null, { params: { status } });

// ─── Crawler ───────────────────────────────────────────────────────────────
export const startCrawler = () => api.post('/api/crawler/start');

// ─── Enforcement ───────────────────────────────────────────────────────────
export const generateDMCA = (detectionId: string) =>
  api.post('/api/enforcement/generate-dmca', { detection_id: detectionId });

export const getDMCAPdfUrl = (detectionId: string) =>
  `${API_URL}/api/enforcement/${detectionId}/pdf`;

// ─── Forensics ─────────────────────────────────────────────────────────────
export const getHeatmapUrl = (detectionId: string) =>
  `${API_URL}/api/forensics/${detectionId}/heatmap`;

export const getDiffUrl = (detectionId: string) =>
  `${API_URL}/api/forensics/${detectionId}/diff`;

// ─── Analytics ─────────────────────────────────────────────────────────────
export const getDashboardStats = () => api.get('/api/analytics/dashboard');

// ─── Allowlist ─────────────────────────────────────────────────────────────
export const addToAllowlist = (url: string, sourceType: string) =>
  api.post('/api/allowlist/add', { url, source_type: sourceType });

export const listAllowlist = () => api.get('/api/allowlist/');
export const removeFromAllowlist = (id: string) => api.delete(`/api/allowlist/${id}`);

// ─── Community ─────────────────────────────────────────────────────────────
export const submitReport = (url: string, description: string) =>
  api.post('/api/community/report', { url, description });

export const getLeaderboard = () => api.get('/api/community/leaderboard');

export { API_URL };
export default api;
