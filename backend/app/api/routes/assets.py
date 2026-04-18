import os
import uuid
import json
import io
from typing import List
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from sqlalchemy import func
from ...db.database import get_db
from ...models.database import Asset, Organization, Detection
from ...services.fingerprint_service import fingerprint_service
from ...services.detection_service import detection_service
from ...services.enforcement_service import enforcement_service
from ..schemas.assets import AssetBase, AssetDetail, UploadResponse, RescanResponse
from PIL import Image

router = APIRouter()

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "uploads")


@router.post("/upload", response_model=UploadResponse)
async def upload_asset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload an image asset and generate fingerprints."""
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type and file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail=f"File type {file.content_type} not supported. Use JPEG, PNG, WebP, or GIF.")

    # Get or create demo org
    org = db.query(Organization).first()
    if not org:
        org = Organization(name="Demo Sports Org")
        db.add(org)
        db.commit()
        db.refresh(org)

    contents = await file.read()

    # Generate all fingerprints
    try:
        phash = fingerprint_service.generate_phash(contents)
        dhash = fingerprint_service.generate_dhash(contents)
        ahash = fingerprint_service.generate_ahash(contents)
        color_hist = fingerprint_service.generate_color_histogram(contents)
        sift_data = fingerprint_service.extract_sift_keypoints(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process image: {str(e)}")

    # Save file to disk
    file_uuid = str(uuid.uuid4())
    safe_filename = file.filename or "upload.jpg"
    stored_filename = f"{file_uuid}_{safe_filename}"
    file_path = os.path.join(UPLOADS_DIR, stored_filename)
    os.makedirs(UPLOADS_DIR, exist_ok=True)

    with open(file_path, "wb") as f:
        f.write(contents)

    # Create asset record
    asset_id = str(uuid.uuid4())
    asset = Asset(
        id=asset_id,
        organization_id=org.id,
        file_name=safe_filename,
        image_url=f"/uploads/{stored_filename}",
        file_path=file_path,
        file_size=len(contents),
        phash=phash,
        dhash=dhash,
        ahash=ahash,
        color_histogram=color_hist,
        sift_features=sift_data.get("keypoints", []),
        sift_keypoints_count=sift_data.get("count", 0),
        thumbnail_generated=True
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)

    return {
        "message": f"Asset {safe_filename} uploaded and fingerprinted",
        "asset_id": asset.id,
        "file_name": asset.file_name,
        "phash": phash,
        "dhash": dhash,
        "ahash": ahash,
        "sift_keypoints_count": sift_data.get("count", 0),
        "color_histogram": color_hist[:20] + "..." if color_hist else "",
        "file_size": len(contents)
    }


@router.get("/", response_model=List[AssetBase])
async def list_assets(db: Session = Depends(get_db)):
    """List all assets with detection counts."""
    assets = db.query(Asset).order_by(Asset.uploaded_at.desc()).all()

    result = []
    for a in assets:
        det_count = db.query(Detection).filter(Detection.asset_id == a.id).count()
        result.append({
            "id": a.id,
            "file_name": a.file_name,
            "phash": a.phash,
            "dhash": a.dhash,
            "ahash": a.ahash,
            "uploaded_at": a.uploaded_at.isoformat() if a.uploaded_at else None,
            "detection_count": det_count,
            "thumbnail_url": f"/api/assets/{a.id}/thumbnail",
            "file_size": a.file_size,
            "sift_keypoints_count": a.sift_keypoints_count or 0
        })

    return result


@router.get("/{asset_id}", response_model=AssetDetail)
async def get_asset(asset_id: str, db: Session = Depends(get_db)):
    """Get full asset detail with detection history."""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    detections = db.query(Detection).filter(Detection.asset_id == asset_id).order_by(Detection.detected_at.desc()).all()

    det_list = []
    for d in detections:
        det_list.append({
            "id": d.id,
            "match_url": d.match_url,
            "platform": d.platform,
            "similarity_score": round(d.similarity_score, 4) if d.similarity_score else 0,
            "match_type": d.match_type,
            "status": d.status,
            "estimated_views": d.estimated_views or 0,
            "estimated_revenue_lost": round(d.estimated_revenue_lost or 0, 2),
            "detected_at": d.detected_at.isoformat() if d.detected_at else None,
        })

    return {
        "id": asset.id,
        "file_name": asset.file_name,
        "phash": asset.phash,
        "dhash": asset.dhash,
        "ahash": asset.ahash,
        "color_histogram": asset.color_histogram,
        "sift_keypoints_count": asset.sift_keypoints_count or 0,
        "file_size": asset.file_size,
        "uploaded_at": asset.uploaded_at.isoformat() if asset.uploaded_at else None,
        "thumbnail_url": f"/api/assets/{asset.id}/thumbnail",
        "detection_count": len(det_list),
        "detections": det_list,
    }


@router.get("/{asset_id}/thumbnail")
async def get_thumbnail(asset_id: str, db: Session = Depends(get_db)):
    """Return the uploaded image resized to 300×300px as image/jpeg."""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    file_path = asset.file_path
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image file not found on disk")

    try:
        img = Image.open(file_path)
        img = img.convert("RGB")
        img.thumbnail((300, 300), Image.LANCZOS)

        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=85)
        buffer.seek(0)

        return Response(content=buffer.getvalue(), media_type="image/jpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate thumbnail: {str(e)}")


@router.delete("/{asset_id}")
async def delete_asset(asset_id: str, db: Session = Depends(get_db)):
    """Delete asset, its file on disk, and cascade remove all detections."""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Delete file from disk
    if asset.file_path and os.path.exists(asset.file_path):
        try:
            os.remove(asset.file_path)
        except Exception:
            pass  # File cleanup is best-effort

    # Delete from DB (detections cascade)
    db.delete(asset)
    db.commit()

    return {"message": f"Asset {asset.file_name} deleted successfully", "asset_id": asset_id}


@router.post("/{asset_id}/re-scan", response_model=RescanResponse)
async def rescan_asset(asset_id: str, db: Session = Depends(get_db)):
    """Re-run detection for this asset against all other assets."""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    if not asset.phash:
        raise HTTPException(status_code=400, detail="Asset has no fingerprint data")

    results = detection_service.search_similar_assets(
        db,
        target_phash=asset.phash,
        target_dhash=asset.dhash or "",
        target_ahash=asset.ahash or "",
        target_color_hist=asset.color_histogram or "",
        threshold=0.70,
        exclude_asset_id=asset_id
    )

    detections = detection_service.create_detection_records(db, results, source_url=f"re-scan:{asset.file_name}")

    return {
        "message": f"Re-scan complete for {asset.file_name}",
        "matches_found": len(results),
        "detections_created": len(detections),
        "results": [
            {
                "asset_name": r["asset"].file_name,
                "combined_score": r["combined_score"],
                "match_type": r["match_type"]
            }
            for r in results
        ]
    }


@router.get("/{asset_id}/certificate")
async def get_certificate(asset_id: str, db: Session = Depends(get_db)):
    """Generate and return a PDF certificate of originality."""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    org = db.query(Organization).filter(Organization.id == asset.organization_id).first()
    org_name = org.name if org else "SportShield Protected Organization"

    pdf_bytes = enforcement_service.generate_certificate_pdf(asset, org_name)
    if not pdf_bytes:
        raise HTTPException(status_code=500, detail="Failed to generate certificate PDF")

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=certificate_{asset_id[:8]}.pdf"}
    )
