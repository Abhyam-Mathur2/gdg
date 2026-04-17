from sqlalchemy.orm import Session
from sqlalchemy import func
from ..models.database import Detection, Asset, Organization

class AnalyticsService:
    @staticmethod
    def get_organization_stats(db: Session, org_id: str):
        total_detections = db.query(Detection).join(Asset).filter(Asset.organization_id == org_id).count()
        
        # Mock view counts and CPM for demo
        avg_views_per_detection = 5000
        avg_cpm = 10.0 # $10 per 1000 views
        
        estimated_total_views = total_detections * avg_views_per_detection
        estimated_revenue_lost = (estimated_total_views / 1000) * avg_cpm
        
        return {
            "total_detections": total_detections,
            "estimated_total_views": estimated_total_views,
            "estimated_revenue_lost": estimated_revenue_lost,
            "cpm": avg_cpm,
            "recovered_revenue": estimated_revenue_lost * 0.3 # Assume 30% recovery for demo
        }

analytics_service = AnalyticsService()
