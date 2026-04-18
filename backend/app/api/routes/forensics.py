import os
from fastapi import APIRouter, Response, Depends, HTTPException
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.forensics_service import forensics_service
from ...models.database import Detection, Asset

router = APIRouter()


@router.get("/{detection_id}/heatmap")
async def get_heatmap(detection_id: str, db: Session = Depends(get_db)):
    """Generate a forensic heatmap for a detection using the original asset image."""
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    asset = db.query(Asset).filter(Asset.id == detection.asset_id).first()

    image_bytes = None
    if asset and asset.file_path and os.path.exists(asset.file_path):
        with open(asset.file_path, "rb") as f:
            image_bytes = f.read()

    if image_bytes:
        heatmap = forensics_service.generate_heatmap(image_bytes)
    else:
        # Fallback to placeholder
        heatmap = forensics_service._generate_placeholder_heatmap()

    return Response(content=heatmap, media_type="image/png")


@router.get("/{detection_id}/diff")
async def get_diff(detection_id: str, db: Session = Depends(get_db)):
    """Generate a pixel-level difference image between original and suspect."""
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    asset = db.query(Asset).filter(Asset.id == detection.asset_id).first()
    
    if not asset or not asset.file_path or not os.path.exists(asset.file_path):
        raise HTTPException(status_code=404, detail="Original asset file not found")
        
    if not detection.suspect_image_path or not os.path.exists(detection.suspect_image_path):
        # If no suspect image, just return heatmap as fallback
        with open(asset.file_path, "rb") as f:
            original_bytes = f.read()
        diff = forensics_service.generate_heatmap(original_bytes)
        return Response(content=diff, media_type="image/png")

    with open(asset.file_path, "rb") as f:
        original_bytes = f.read()
    with open(detection.suspect_image_path, "rb") as f:
        suspect_bytes = f.read()

    diff = forensics_service.generate_diff_image(original_bytes, suspect_bytes)
    return Response(content=diff, media_type="image/png")
