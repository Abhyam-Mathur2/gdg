# 🛡️ SportShield AI

**Intelligent Digital Sports Media Protection Platform**

SportShield AI gives sports organizations enterprise-grade IP protection against unauthorized redistribution of official media. Upload your original content, and SportShield will fingerprint it using perceptual hashing (pHash, dHash, aHash), SIFT feature extraction, and color histogram analysis — then continuously monitor platforms like TikTok, Instagram, YouTube, Reddit, and more for unauthorized copies.

## 🚀 Quick Start (3 Steps)

### Option A: Docker (Recommended)

```bash
# 1. Clone the repo
git clone <repo-url> && cd sportshield

# 2. Build and start
docker-compose up --build

# 3. Open in browser
# Frontend: http://localhost:3000
# API Docs: http://localhost:8000/docs
```

### Option B: Local Development

```bash
# 1. Start the Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. Start the Frontend (new terminal)
cd frontend
npm install
npm start

# 3. Open http://localhost:3000
```

## 📸 Features

| Feature | Description |
|---------|-------------|
| **Asset Upload & Fingerprinting** | Upload images → get pHash, dHash, aHash, SIFT keypoints, color histograms |
| **Real-Time Detection** | Compare any suspicious image against your library with tri-hash weighted scoring |
| **Platform Crawler** | Simulated crawl across 7 platforms generating realistic detections |
| **DMCA Generation** | Full legal DMCA takedown notices with PDF export (17 U.S.C. § 512) |
| **Forensic Heatmaps** | OpenCV-powered edge detection and modification zone visualization |
| **Revenue Analytics** | Dashboard with charts, platform breakdown, ROI calculator |
| **Certificate of Originality** | PDF certificates with hash fingerprints for registered content |

## 🏗️ Tech Stack

- **Frontend**: React 18 + TypeScript + TailwindCSS + Recharts + Lucide Icons + Axios
- **Backend**: FastAPI + SQLAlchemy + SQLite
- **Image Processing**: imagehash, OpenCV, Pillow, scikit-image
- **PDF Generation**: ReportLab
- **Containerization**: Docker + Docker Compose

## 📊 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/assets/upload` | Upload and fingerprint an image |
| GET | `/api/assets/` | List all assets |
| GET | `/api/assets/{id}/thumbnail` | Get 300×300 thumbnail |
| DELETE | `/api/assets/{id}` | Delete asset + cascade |
| POST | `/api/detect/against-dataset` | Compare image against library |
| POST | `/api/crawler/start` | Run platform crawler |
| POST | `/api/enforcement/generate-dmca` | Generate DMCA letter |
| GET | `/api/enforcement/{id}/pdf` | Download DMCA PDF |
| GET | `/api/forensics/{id}/heatmap` | Get forensic heatmap |
| GET | `/api/analytics/dashboard` | Dashboard statistics |

Full API documentation at: `http://localhost:8000/docs`

## 📄 License

MIT
