from pydantic import BaseModel
from typing import List, Optional
from .assets import DetectionBase

class MonthlyTrend(BaseModel):
    month: str
    detections: int
    revenue_lost: float
    recovered: float

class PlatformBreakdown(BaseModel):
    platform: str
    count: int
    revenue_impact: float

class TopStolenAsset(BaseModel):
    name: str
    asset_id: str
    detections: int
    revenue_lost: float

class DashboardStats(BaseModel):
    total_assets: int
    total_detections: int
    pending_detections: int
    platforms_affected: List[str]
    estimated_revenue_lost: float
    recovered_revenue: float
    dmca_actions: int
    monthly_trend: List[MonthlyTrend]
    platform_breakdown: List[PlatformBreakdown]
    top_stolen_assets: List[TopStolenAsset]
    recent_detections: List[DetectionBase]
