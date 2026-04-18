from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.crawler_service import crawler_service
from ...models.database import Organization
from ..schemas.crawler import CrawlerResponse

router = APIRouter()


@router.post("/start", response_model=CrawlerResponse)
async def start_crawler(db: Session = Depends(get_db)):
    """Start the simulated crawl across platforms."""
    org = db.query(Organization).first()
    if not org:
        # Auto-create org for demo
        org = Organization(name="Demo Sports Org")
        db.add(org)
        db.commit()
        db.refresh(org)

    result = crawler_service.run_mock_crawl(db, org.id)

    return {
        "message": "Crawl completed successfully",
        "platforms_scanned": result.get("platforms_scanned", []),
        "total_matches_found": result.get("total_matches", 0),
        "new_detections": result.get("new_detections", 0),
        "matches": result.get("matches", [])
    }
