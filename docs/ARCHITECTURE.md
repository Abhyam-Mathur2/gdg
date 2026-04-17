# SportShield AI - System Architecture

## Architecture Overview
SportShield AI is built as a modular micro-service architecture composed of a FastAPI backend and a React-based frontend.

### Component Diagram

1. **Frontend (React/TypeScript)**
   - Dashboard: High-level overview of protected assets and active detections.
   - Asset Manager: Upload and fingerprinting of original media.
   - Enforcement Engine: DMCA generation and tracking.
   - Analytics Dashboard: Visualization of recovered revenue.

2. **Backend (FastAPI/Python)**
   - API Routes: Standardized REST endpoints.
   - Fingerprint Engine: Generates pHash (Hamming distance) and SIFT (feature matching).
   - Detection Engine: Searches existing asset library for similarities.
   - Crawler Service: Simulated platform monitoring across TikTok, Instagram, and YouTube.
   - Forensics Engine: Generates heatmap visualizations for match evidence.

3. **Data Layer**
   - SQLite: Local development database.
   - PostgreSQL (Compatible): Production-ready schema with support for JSONB (SIFT features).
   - Redis: Broker for Celery tasks (in production).

### Forensic Detection Flow
1. **Upload Original**: Image is uploaded → pHash is calculated and indexed.
2. **Crawl Platforms**: Crawler scans third-party URLs → extracts image/video frame.
3. **Compare**: Crawled content is hashed → compared with indexed pHashes.
4. **Flag Violation**: If similarity > 80% → Detection record is created.
5. **Generate Evidence**: Forensic heatmap is generated → Side-by-side report created.
6. **Enforce**: Admin reviews evidence → One-click DMCA generation.
