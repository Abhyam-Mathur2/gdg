import os
import uuid
import io
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.fingerprint_service import fingerprint_service
from ...services.detection_service import detection_service
from ...services.forensics_service import forensics_service
from ...models.database import Detection, Asset
from ..schemas.detection import DetectAgainstDatasetResponse, DetectionListItem
from typing import List
import datetime

router = APIRouter()

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "uploads")


@router.post("/against-dataset", response_model=DetectAgainstDatasetResponse)
async def detect_against_dataset(
    file: UploadFile = File(...),
    threshold: float = Query(0.70, ge=0.5, le=0.99),
    db: Session = Depends(get_db)
):
    """Upload an image and compare against all registered assets using tri-hash scoring."""
    contents = await file.read()

    # Generate fingerprints for the uploaded image
    try:
        phash = fingerprint_service.generate_phash(contents)
        dhash = fingerprint_service.generate_dhash(contents)
        ahash = fingerprint_service.generate_ahash(contents)
        color_hist = fingerprint_service.generate_color_histogram(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process image: {str(e)}")

    # Search for similar assets
    results = detection_service.search_similar_assets(
        db,
        target_phash=phash,
        target_dhash=dhash,
        target_ahash=ahash,
        target_color_hist=color_hist,
        target_image_bytes=contents,
        threshold=threshold
    )

    # Create detection records
    detections = detection_service.create_detection_records(
        db, results, 
        source_url=f"detect-upload:{file.filename or 'unknown'}",
        suspect_image_bytes=contents
    )

    # Build response with detection IDs
    response_results = []
    for i, result in enumerate(results):
        asset = result["asset"]
        det_id = detections[i].id if i < len(detections) else None

        response_results.append({
            "detection_id": det_id,
            "asset_id": asset.id,
            "asset_name": asset.file_name,
            "similarity_score": result["combined_score"],
            "phash_similarity": result["phash_similarity"],
            "dhash_similarity": result["dhash_similarity"],
            "ahash_similarity": result["ahash_similarity"],
            "color_similarity": result["color_similarity"],
            "match_type": result["match_type"],
            "thumbnail_url": f"/api/assets/{asset.id}/thumbnail",
        })

    total_assets = db.query(Asset).count()

    return {
        "query_phash": phash,
        "query_dhash": dhash,
        "query_ahash": ahash,
        "total_assets_compared": total_assets,
        "matches_found": len(results),
        "threshold_used": threshold,
        "results": response_results
    }


@router.get("/", response_model=List[DetectionListItem])
async def list_detections(
    platform: str = Query(None),
    status: str = Query(None),
    min_similarity: float = Query(None),
    max_similarity: float = Query(None),
    db: Session = Depends(get_db)
):
    """List all detections with optional filters."""
    query = db.query(Detection).join(Asset)

    if platform:
        query = query.filter(Detection.platform == platform)
    if status:
        query = query.filter(Detection.status == status)
    if min_similarity is not None:
        query = query.filter(Detection.similarity_score >= min_similarity)
    if max_similarity is not None:
        query = query.filter(Detection.similarity_score <= max_similarity)

    detections = query.order_by(Detection.detected_at.desc()).all()

    result = []
    for d in detections:
        asset_name = d.asset.file_name if d.asset else "Unknown"
        result.append({
            "id": d.id,
            "asset_id": d.asset_id,
            "asset_name": asset_name,
            "match_url": d.match_url,
            "platform": d.platform,
            "similarity_score": round(d.similarity_score, 4) if d.similarity_score else 0,
            "match_type": d.match_type or "Unknown",
            "status": d.status,
            "estimated_views": d.estimated_views or 0,
            "estimated_revenue_lost": round(d.estimated_revenue_lost or 0, 2),
            "detected_at": d.detected_at.isoformat() if d.detected_at else None,
            "thumbnail_url": f"/api/assets/{d.asset_id}/thumbnail" if d.asset_id else None,
        })

    return result


@router.patch("/{detection_id}/status")
async def update_detection_status(detection_id: str, status: str = Query(...), db: Session = Depends(get_db)):
    """Update detection status: pending → dmca_sent → removal_verified."""
    valid_statuses = ["pending", "dmca_sent", "removal_verified", "allowlisted"]
    if status not in valid_statuses:
        raise HTTPException(status_code=422, detail=f"Invalid status. Must be one of: {valid_statuses}")

    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    detection.status = status
    if status == "dmca_sent":
        detection.dmca_generated_at = datetime.datetime.utcnow()
    elif status == "removal_verified":
        detection.removal_verified_at = datetime.datetime.utcnow()

    db.commit()

    return {"message": f"Detection status updated to {status}", "detection_id": detection_id}
