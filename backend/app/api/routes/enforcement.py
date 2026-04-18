from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.enforcement_service import enforcement_service
from ...models.database import Detection
from ..schemas.enforcement import DMCARequest, DMCAResponse
import datetime

router = APIRouter()


@router.post("/generate-dmca", response_model=DMCAResponse)
async def generate_dmca(request: DMCARequest, db: Session = Depends(get_db)):
    """Generate a full DMCA takedown notice for a detection."""
    detection = db.query(Detection).filter(Detection.id == request.detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    letter = enforcement_service.generate_dmca_letter(detection)

    # Update detection status
    detection.dmca_generated_at = datetime.datetime.utcnow()
    if detection.status == "pending":
        detection.status = "dmca_sent"
    db.commit()

    return {
        "detection_id": request.detection_id,
        "dmca_letter": letter,
        "generated_at": detection.dmca_generated_at.isoformat()
    }


@router.get("/{detection_id}/pdf")
async def download_dmca_pdf(detection_id: str, db: Session = Depends(get_db)):
    """Generate and download a DMCA takedown notice as PDF."""
    detection = db.query(Detection).filter(Detection.id == detection_id).first()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    pdf_bytes = enforcement_service.generate_dmca_pdf(detection)
    if not pdf_bytes:
        raise HTTPException(status_code=500, detail="Failed to generate PDF. reportlab may not be installed.")

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=DMCA_Notice_{detection_id[:8]}.pdf"
        }
    )
