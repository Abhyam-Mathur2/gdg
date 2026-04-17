import random
import time
from typing import List, Dict
from sqlalchemy.orm import Session
from ..models.database import Asset, Detection, Organization

class CrawlerService:
    @staticmethod
    def run_mock_crawl(db: Session, org_id: str) -> List[Dict]:
        assets = db.query(Asset).filter(Asset.organization_id == org_id).all()
        if not assets:
            return []
        
        platforms = ["tiktok", "instagram", "youtube", "twitter", "reddit"]
        results = []
        
        # Simulate scanning 100 items
        for _ in range(10):
            platform = random.choice(platforms)
            asset = random.choice(assets)
            
            # Simulate a match
            similarity = random.uniform(0.75, 0.99)
            
            detection = Detection(
                asset_id=asset.id,
                match_url=f"https://{platform}.com/v/{random.randint(100000, 999999)}",
                platform=platform,
                similarity_score=similarity,
                status="pending"
            )
            db.add(detection)
            results.append({
                "platform": platform,
                "asset_name": asset.file_name,
                "similarity": similarity,
                "url": detection.match_url
            })
            
        db.commit()
        return results

crawler_service = CrawlerService()
