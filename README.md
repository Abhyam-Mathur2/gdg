# SportShield AI - Intelligent Digital Sports Media Protection Platform

SportShield AI is a production-grade MVP designed to protect high-value sports media from unauthorized usage across the internet. It democratizes enterprise-grade IP protection for sports organizations of all sizes.

## 🚀 Key Features
- **Multi-Modal Fingerprinting**: Hybrid detection using pHash, SIFT features, and color histograms.
- **Real-Time Internet Crawler**: Proactively monitors platforms like TikTok, Instagram, and YouTube.
- **Automated DMCA Generation**: One-click legal enforcement and takedown tracking.
- **Revenue Impact Calculator**: Real-time ROI analysis showing recovered revenue.
- **Forensic Evidence**: Visual heatmaps proving unauthorized content usage.

## 🛠️ Tech Stack
- **Backend**: FastAPI (Python), SQLAlchemy, OpenCV, imagehash.
- **Frontend**: React (TypeScript), TailwindCSS, Recharts, Lucide Icons.
- **Database**: SQLite (Local Dev) / PostgreSQL compatible schema.
- **Task Queue**: Celery (Optional for production scale).

## 🏃 Quick Start
### Prerequisites
- Docker & Docker Compose
- Python 3.10+
- Node.js 18+

### Running the Project
```bash
# Start all services
docker-compose up --build
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 📊 Business Impact
SportShield AI addresses UN SDG 8 (Decent Work & Economic Growth) and SDG 16 (Justice & Institutions) by protecting creator revenue and enforcing intellectual property rights. It enables sports organizations to reclaim significant portions of stolen content revenue annually.
