from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class MatchResult(BaseModel):
    detection_id: Optional[str]
    asset_id: str
    asset_name: str
    similarity_score: float
    phash_similarity: float
    dhash_similarity: float
    ahash_similarity: float
    color_similarity: float
    match_type: str
    thumbnail_url: str

class DetectAgainstDatasetResponse(BaseModel):
    query_phash: str
    query_dhash: str
    query_ahash: str
    total_assets_compared: int
    matches_found: int
    threshold_used: float
    results: List[MatchResult]

class DetectionListItem(BaseModel):
    id: str
    asset_id: str
    asset_name: str
    match_url: str
    platform: str
    similarity_score: float
    match_type: str
    status: str
    estimated_views: int
    estimated_revenue_lost: float
    detected_at: datetime
    thumbnail_url: Optional[str]
