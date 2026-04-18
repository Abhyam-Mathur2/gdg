from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.analytics_service import analytics_service
from ...models.database import Organization
from ..schemas.analytics import DashboardStats

router = APIRouter()


@router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard(db: Session = Depends(get_db)):
    """Get complete dashboard analytics computed from real database data."""
    org = db.query(Organization).first()
    if not org:
        # Auto-create demo org
        org = Organization(name="Demo Sports Org")
        db.add(org)
        db.commit()
        db.refresh(org)

    stats = analytics_service.get_dashboard_stats(db, org.id)
    return stats
