# SportShield AI - API Documentation

## Base URL
`http://localhost:8000/api`

## Authentication
Currently, the MVP uses a simplified session-based approach for the demo. In production, JWT tokens are used.

### Register Organization
`POST /auth/register`
- **Description**: Registers a new sports organization.
- **Response**: `{ "message": "...", "org_id": "..." }`

---

## Asset Management

### Upload Asset
`POST /assets/upload`
- **Multipart Form Data**: `file` (Image/Video)
- **Description**: Uploads an original asset, generates multi-modal fingerprints (pHash, SIFT), and stores them.
- **Response**: `{ "asset_id": "...", "phash": "..." }`

### List Assets
`GET /assets/`
- **Description**: Returns all protected assets for the organization.

---

## Detection & Fingerprinting

### Detect Against Dataset
`POST /detect/against-dataset`
- **Multipart Form Data**: `file` (Suspicious Image)
- **Description**: Compares an uploaded image against the entire organization's database using pHash similarity.
- **Response**: List of matching assets with similarity scores.

---

## Crawler

### Start Live Crawler
`POST /crawler/start`
- **Description**: Initiates a mock crawl across TikTok, Instagram, and YouTube.
- **Response**: List of "detected" unauthorized uses found during the scan.

---

## Enforcement

### Generate DMCA
`POST /enforcement/generate-dmca?detection_id={id}`
- **Description**: Generates a legally formatted DMCA takedown notice based on forensic match data.

---

## Analytics

### Dashboard Stats
`GET /analytics/dashboard`
- **Description**: Returns high-level metrics including total detections, estimated revenue lost, and recovered revenue.
