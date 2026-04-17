from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.analytics_service import analytics_service
from ...models.database import Organization

router = APIRouter()

@router.get("/dashboard")
async def get_dashboard(db: Session = Depends(get_db)):
    org = db.query(Organization).first()
    if not org:
        return {"message": "No organization found"}
        
    stats = analytics_service.get_organization_stats(db, org.id)
    return stats
