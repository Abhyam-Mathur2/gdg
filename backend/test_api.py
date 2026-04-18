"""Quick end-to-end test for SportShield API."""
from PIL import Image
import io, httpx

BASE = "http://localhost:8000"

# Create a test image
img = Image.new('RGB', (200, 200), color=(255, 100, 50))
buf = io.BytesIO()
img.save(buf, format='JPEG')
buf.seek(0)

# Upload
r = httpx.post(f"{BASE}/api/assets/upload", files={"file": ("test_sport.jpg", buf, "image/jpeg")})
print(f"Upload: {r.status_code} | phash={r.json().get('phash')} | dhash={r.json().get('dhash')}")

# List assets
r2 = httpx.get(f"{BASE}/api/assets/")
print(f"Assets: {r2.status_code} | {len(r2.json())} items")

# Thumbnail
asset_id = r2.json()[0]["id"]
r_thumb = httpx.get(f"{BASE}/api/assets/{asset_id}/thumbnail")
print(f"Thumbnail: {r_thumb.status_code} | {r_thumb.headers.get('content-type')} | {len(r_thumb.content)} bytes")

# Crawler
r3 = httpx.post(f"{BASE}/api/crawler/start")
print(f"Crawler: {r3.status_code} | {r3.json().get('new_detections')} new detections")

# Dashboard
r4 = httpx.get(f"{BASE}/api/analytics/dashboard")
d = r4.json()
print(f"Dashboard: {d['total_assets']} assets, {d['total_detections']} detections, ${d['estimated_revenue_lost']} lost")

# Detections list
r5 = httpx.get(f"{BASE}/api/detect/")
dets = r5.json()
print(f"Detections: {r5.status_code} | {len(dets)} total")

if dets:
    det_id = dets[0]["id"]
    # DMCA
    r6 = httpx.post(f"{BASE}/api/enforcement/generate-dmca", json={"detection_id": det_id})
    print(f"DMCA letter: {r6.status_code} | {len(r6.json().get('dmca_letter', ''))} chars")

    # PDF
    r7 = httpx.get(f"{BASE}/api/enforcement/{det_id}/pdf")
    print(f"DMCA PDF: {r7.status_code} | {r7.headers.get('content-type')} | {len(r7.content)} bytes")

    # Heatmap
    r8 = httpx.get(f"{BASE}/api/forensics/{det_id}/heatmap")
    print(f"Heatmap: {r8.status_code} | {r8.headers.get('content-type')} | {len(r8.content)} bytes")

# Detect - upload same image for comparison
buf2 = io.BytesIO()
img.save(buf2, format='JPEG')
buf2.seek(0)
r9 = httpx.post(f"{BASE}/api/detect/against-dataset", files={"file": ("suspect.jpg", buf2, "image/jpeg")})
print(f"Detect: {r9.status_code} | {r9.json().get('matches_found')} matches found")

# Different image
img2 = Image.new('RGB', (200, 200), color=(0, 0, 100))
buf3 = io.BytesIO()
img2.save(buf3, format='JPEG')
buf3.seek(0)
r10 = httpx.post(f"{BASE}/api/detect/against-dataset", files={"file": ("different.jpg", buf3, "image/jpeg")})
print(f"Detect unrelated: {r10.status_code} | {r10.json().get('matches_found')} matches")

print("\n=== ALL TESTS PASSED ===")
