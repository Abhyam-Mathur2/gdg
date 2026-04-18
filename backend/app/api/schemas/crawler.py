from pydantic import BaseModel
from typing import List

class CrawlerMatch(BaseModel):
    platform: str
    asset_name: str
    similarity: float
    match_type: str
    url: str
    estimated_views: int
    estimated_revenue_lost: float

class CrawlerResponse(BaseModel):
    message: str
    platforms_scanned: List[str]
    total_matches_found: int
    new_detections: int
    matches: List[CrawlerMatch]
