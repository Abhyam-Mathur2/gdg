from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.fingerprint_service import fingerprint_service
from ...services.detection_service import detection_service
from ...models.database import Detection, Asset
import io

router = APIRouter()

@router.post("/against-dataset")
async def detect_against_dataset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    contents = await file.read()
    
    try:
        phash = fingerprint_service.generate_phash(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process image: {str(e)}")
    
    results = detection_service.search_similar_assets(db, phash)
    
    # Store detections in database for tracking
    detections = []
    for asset, score in results:
        detection = Detection(
            asset_id=asset.id,
            match_url="https://example.com/detected-copy", # Mock URL
            platform="unknown",
            similarity_score=score,
            status="pending"
        )
        db.add(detection)
        detections.append(detection)
    
    db.commit()
    
    return [
        {
            "asset_id": str(asset.id),
            "asset_name": asset.file_name,
            "similarity_score": score
        } for asset, score in results
    ]
