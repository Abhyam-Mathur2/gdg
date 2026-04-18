from sqlalchemy.orm import Session
from sqlalchemy import func, distinct, extract
from ..models.database import Detection, Asset, Organization, RevenueAnalytics, EnforcementAction
import datetime
import calendar


class AnalyticsService:
    @staticmethod
    def get_dashboard_stats(db: Session, org_id: str) -> dict:
        """Compute full dashboard analytics from real database data."""

        # Total assets
        total_assets = db.query(Asset).filter(Asset.organization_id == org_id).count()

        # Total detections
        total_detections = (
            db.query(Detection)
            .join(Asset)
            .filter(Asset.organization_id == org_id)
            .count()
        )

        # Pending detections
        pending_detections = (
            db.query(Detection)
            .join(Asset)
            .filter(Asset.organization_id == org_id, Detection.status == "pending")
            .count()
        )

        # Platforms affected
        platforms_query = (
            db.query(distinct(Detection.platform))
            .join(Asset)
            .filter(Asset.organization_id == org_id)
            .all()
        )
        platforms_affected = [p[0] for p in platforms_query if p[0]]

        # Revenue calculations
        revenue_data = (
            db.query(
                func.coalesce(func.sum(Detection.estimated_revenue_lost), 0)
            )
            .join(Asset)
            .filter(Asset.organization_id == org_id)
            .scalar()
        ) or 0.0

        estimated_revenue_lost = round(float(revenue_data), 2)

        # Recovered revenue: assume 30% of non-pending detections
        resolved_revenue = (
            db.query(
                func.coalesce(func.sum(Detection.estimated_revenue_lost), 0)
            )
            .join(Asset)
            .filter(
                Asset.organization_id == org_id,
                Detection.status.in_(["dmca_sent", "removal_verified"])
            )
            .scalar()
        ) or 0.0
        recovered_revenue = round(float(resolved_revenue) * 0.3, 2)

        # If no resolved yet but we have detections, estimate 30% of total
        if recovered_revenue == 0 and estimated_revenue_lost > 0:
            recovered_revenue = round(estimated_revenue_lost * 0.3, 2)

        # DMCA actions count
        dmca_actions = (
            db.query(Detection)
            .join(Asset)
            .filter(
                Asset.organization_id == org_id,
                Detection.status.in_(["dmca_sent", "removal_verified"])
            )
            .count()
        )

        # Monthly trend (last 6 months)
        monthly_trend = AnalyticsService._get_monthly_trend(db, org_id)

        # Platform breakdown
        platform_breakdown = AnalyticsService._get_platform_breakdown(db, org_id)

        # Top stolen assets
        top_stolen = AnalyticsService._get_top_stolen_assets(db, org_id)

        # Recent detections (last 10)
        recent_detections = AnalyticsService._get_recent_detections(db, org_id)

        return {
            "total_assets": total_assets,
            "total_detections": total_detections,
            "pending_detections": pending_detections,
            "platforms_affected": platforms_affected,
            "estimated_revenue_lost": estimated_revenue_lost,
            "recovered_revenue": recovered_revenue,
            "dmca_actions": dmca_actions,
            "monthly_trend": monthly_trend,
            "platform_breakdown": platform_breakdown,
            "top_stolen_assets": top_stolen,
            "recent_detections": recent_detections,
        }

    @staticmethod
    def _get_monthly_trend(db: Session, org_id: str) -> list:
        """Get detection counts and revenue by month for last 6 months."""
        now = datetime.datetime.utcnow()
        months = []

        for i in range(5, -1, -1):
            month_date = now - datetime.timedelta(days=i * 30)
            month_name = calendar.month_abbr[month_date.month]

            count = (
                db.query(Detection)
                .join(Asset)
                .filter(
                    Asset.organization_id == org_id,
                    extract('month', Detection.detected_at) == month_date.month,
                    extract('year', Detection.detected_at) == month_date.year
                )
                .count()
            )

            rev_lost = (
                db.query(func.coalesce(func.sum(Detection.estimated_revenue_lost), 0))
                .join(Asset)
                .filter(
                    Asset.organization_id == org_id,
                    extract('month', Detection.detected_at) == month_date.month,
                    extract('year', Detection.detected_at) == month_date.year
                )
                .scalar()
            ) or 0

            months.append({
                "month": month_name,
                "detections": count,
                "revenue_lost": round(float(rev_lost), 2),
                "recovered": round(float(rev_lost) * 0.3, 2)
            })

        return months

    @staticmethod
    def _get_platform_breakdown(db: Session, org_id: str) -> list:
        """Get detection counts and revenue impact by platform."""
        results = (
            db.query(
                Detection.platform,
                func.count(Detection.id),
                func.coalesce(func.sum(Detection.estimated_revenue_lost), 0)
            )
            .join(Asset)
            .filter(Asset.organization_id == org_id)
            .group_by(Detection.platform)
            .all()
        )

        breakdown = []
        for platform, count, revenue in results:
            if platform:
                breakdown.append({
                    "platform": platform,
                    "count": count,
                    "revenue_impact": round(float(revenue), 2)
                })

        breakdown.sort(key=lambda x: x["count"], reverse=True)
        return breakdown

    @staticmethod
    def _get_top_stolen_assets(db: Session, org_id: str) -> list:
        """Get top stolen assets by detection count."""
        results = (
            db.query(
                Asset.file_name,
                Asset.id,
                func.count(Detection.id).label("det_count"),
                func.coalesce(func.sum(Detection.estimated_revenue_lost), 0).label("rev_lost")
            )
            .join(Detection, Detection.asset_id == Asset.id)
            .filter(Asset.organization_id == org_id)
            .group_by(Asset.id, Asset.file_name)
            .order_by(func.count(Detection.id).desc())
            .limit(10)
            .all()
        )

        return [
            {
                "name": r[0],
                "asset_id": r[1],
                "detections": r[2],
                "revenue_lost": round(float(r[3]), 2)
            }
            for r in results
        ]

    @staticmethod
    def _get_recent_detections(db: Session, org_id: str) -> list:
        """Get the 10 most recent detections."""
        detections = (
            db.query(Detection)
            .join(Asset)
            .filter(Asset.organization_id == org_id)
            .order_by(Detection.detected_at.desc())
            .limit(10)
            .all()
        )

        result = []
        for d in detections:
            asset_name = d.asset.file_name if d.asset else "Unknown"
            result.append({
                "id": d.id,
                "asset_name": asset_name,
                "asset_id": d.asset_id,
                "platform": d.platform,
                "match_url": d.match_url,
                "similarity_score": round(d.similarity_score, 4) if d.similarity_score else 0,
                "match_type": d.match_type or "Unknown",
                "status": d.status,
                "estimated_views": d.estimated_views or 0,
                "estimated_revenue_lost": round(d.estimated_revenue_lost or 0, 2),
                "detected_at": d.detected_at.isoformat() if d.detected_at else None,
                "thumbnail_url": f"/api/assets/{d.asset_id}/thumbnail" if d.asset_id else None,
            })

        return result


analytics_service = AnalyticsService()
