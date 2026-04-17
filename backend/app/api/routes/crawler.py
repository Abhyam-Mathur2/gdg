from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...services.crawler_service import crawler_service
from ...models.database import Organization

router = APIRouter()

@router.post("/start")
async def start_crawler(db: Session = Depends(get_db)):
    org = db.query(Organization).first()
    if not org:
        return {"message": "No organization found"}
        
    results = crawler_service.run_mock_crawl(db, org.id)
    return {
        "message": "Crawl completed",
        "total_matches_found": len(results),
        "matches": results
    }
