import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...models.database import CommunityReport, Organization
from typing import Optional

router = APIRouter()


class CommunityReportRequest(BaseModel):
    url: str
    description: Optional[str] = ""


@router.post("/report")
async def report_content(request: CommunityReportRequest, db: Session = Depends(get_db)):
    """Submit a community report of potentially infringing content."""
    org = db.query(Organization).first()

    report = CommunityReport(
        id=str(uuid.uuid4()),
        organization_id=org.id if org else None,
        url=request.url,
        description=request.description,
        status="pending_verification"
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return {
        "id": report.id,
        "url": report.url,
        "status": report.status,
        "message": "Community report submitted successfully"
    }


@router.get("/leaderboard")
async def get_leaderboard():
    """Return community leaderboard data (5 top reporters)."""
    return [
        {"rank": 1, "username": "MediaWatchdog42", "reports": 47, "verified": 38, "score": 1520},
        {"rank": 2, "username": "CopyrightHero", "reports": 35, "verified": 29, "score": 1180},
        {"rank": 3, "username": "DigitalGuardian", "reports": 28, "verified": 22, "score": 940},
        {"rank": 4, "username": "IPProtector", "reports": 21, "verified": 17, "score": 710},
        {"rank": 5, "username": "FairUseDefender", "reports": 16, "verified": 12, "score": 520},
    ]


@router.get("/reports")
async def list_reports(db: Session = Depends(get_db)):
    """List all community reports."""
    reports = db.query(CommunityReport).order_by(CommunityReport.created_at.desc()).all()

    return [
        {
            "id": r.id,
            "url": r.url,
            "description": r.description,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None
        }
        for r in reports
    ]


@router.post("/reports/{report_id}/verify")
async def verify_report(report_id: str, db: Session = Depends(get_db)):
    """Mark a community report as verified."""
    report = db.query(CommunityReport).filter(CommunityReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    report.status = "matched"
    db.commit()

    return {"message": "Report verified", "id": report_id, "status": "matched"}
