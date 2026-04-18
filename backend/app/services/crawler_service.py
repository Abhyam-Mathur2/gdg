import random
import time
import json
import uuid
import datetime
from typing import List, Dict
from sqlalchemy.orm import Session
from ..models.database import Asset, Detection, Organization, CrawlLog, RevenueAnalytics


class CrawlerService:
    PLATFORMS = ["tiktok", "instagram", "youtube", "twitter", "reddit", "facebook", "telegram"]

    @staticmethod
    def run_mock_crawl(db: Session, org_id: str) -> Dict:
        """Run a simulated crawl that generates realistic detection results.

        For each asset in the org's library, generates 2-4 random platform detections
        with plausible URLs, similarity scores, view counts, and revenue estimates.
        """
        start_time = time.time()

        assets = db.query(Asset).filter(Asset.organization_id == org_id).all()
        if not assets:
            return {
                "platforms_scanned": [],
                "total_matches": 0,
                "new_detections": 0,
                "matches": []
            }

        platforms_used = set()
        results = []
        total_new = 0

        for asset in assets:
            # 2-4 detections per asset
            num_detections = random.randint(2, 4)
            # Pick random platforms for this asset
            chosen_platforms = random.sample(
                CrawlerService.PLATFORMS,
                min(num_detections, len(CrawlerService.PLATFORMS))
            )

            for platform in chosen_platforms:
                platforms_used.add(platform)

                # Generate plausible data
                fake_id = str(random.randint(10000000, 99999999))
                similarity = round(random.uniform(0.73, 0.98), 4)
                estimated_views = random.randint(500, 500000)
                cpm = round(random.uniform(2.0, 15.0), 2)
                estimated_revenue_lost = round((estimated_views / 1000) * cpm, 2)

                # Determine match type
                if similarity >= 0.95:
                    match_type = "Exact Copy"
                elif similarity >= 0.85:
                    match_type = "Near-Identical"
                elif similarity >= 0.75:
                    match_type = "Modified Version"
                else:
                    match_type = "Suspicious Match"

                match_url = f"https://{platform}.com/v/{fake_id}"

                # Create detection record
                detection = Detection(
                    id=str(uuid.uuid4()),
                    asset_id=asset.id,
                    match_url=match_url,
                    platform=platform,
                    platform_icon=platform,
                    similarity_score=similarity,
                    match_type=match_type,
                    status="pending",
                    detected_at=datetime.datetime.utcnow(),
                    estimated_views=estimated_views,
                    estimated_revenue_lost=estimated_revenue_lost
                )
                db.add(detection)

                # Create revenue analytics record
                revenue_record = RevenueAnalytics(
                    id=str(uuid.uuid4()),
                    organization_id=org_id,
                    detection_id=detection.id,
                    estimated_views=estimated_views,
                    estimated_cpm=cpm,
                    estimated_revenue_lost=estimated_revenue_lost,
                    recovery_status="not_recovered",
                    actual_revenue_recovered=0.0
                )
                db.add(revenue_record)

                total_new += 1
                results.append({
                    "platform": platform,
                    "asset_name": asset.file_name,
                    "similarity": similarity,
                    "match_type": match_type,
                    "url": match_url,
                    "estimated_views": estimated_views,
                    "estimated_revenue_lost": estimated_revenue_lost
                })

        # Create crawl log
        duration = int(time.time() - start_time)
        crawl_log = CrawlLog(
            id=str(uuid.uuid4()),
            organization_id=org_id,
            platforms_scanned=json.dumps(list(platforms_used)),
            total_items_scanned=len(assets) * 100,  # simulate scanning 100 items per asset
            new_matches_found=total_new,
            crawl_duration=max(duration, 1),
            status="success"
        )
        db.add(crawl_log)

        db.commit()

        return {
            "platforms_scanned": list(platforms_used),
            "total_matches": total_new,
            "new_detections": total_new,
            "matches": results
        }


crawler_service = CrawlerService()
