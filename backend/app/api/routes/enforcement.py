from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.enforcement_service import enforcement_service
from ...models.database import Detection

router = APIRouter()

@router.post("/generate-dmca")
async def generate_dmca(detection_id: str, db: Session = Depends(get_db)):
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
        
    letter = enforcement_service.generate_dmca_letter(detection)
    return {
        "detection_id": detection_id,
        "dmca_letter": letter
    }
