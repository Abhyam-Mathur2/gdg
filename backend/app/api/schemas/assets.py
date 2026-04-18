from pydantic import BaseModel, ConfigDict, Field, AliasChoices
from typing import List, Optional
from datetime import datetime

class AssetBase(BaseModel):
    id: str
    file_name: str
    phash: Optional[str]
    dhash: Optional[str]
    ahash: Optional[str]
    uploaded_at: Optional[datetime]
    detection_count: int
    thumbnail_url: str
    file_size: Optional[int]
    sift_keypoints_count: Optional[int]

    class Config:
        orm_mode = True

class DetectionBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    asset_id: str
    asset_name: str
    match_url: str = Field(
        validation_alias=AliasChoices("match_url", "url"),
        serialization_alias="url",
    )
    platform: str
    similarity_score: float = Field(
        validation_alias=AliasChoices("similarity_score", "similarity"),
        serialization_alias="similarity",
    )
    match_type: str
    status: str
    estimated_views: int
    estimated_revenue_lost: float
    detected_at: datetime
    thumbnail_url: Optional[str]

class AssetDetail(AssetBase):
    color_histogram: Optional[str]
    detections: List[DetectionBase]

class UploadResponse(BaseModel):
    message: str
    asset_id: str
    file_name: str
    phash: str
    dhash: str
    ahash: str
    sift_keypoints_count: int
    color_histogram: str
    file_size: int

class RescanResponse(BaseModel):
    message: str
    matches_found: int
    detections_created: int
    results: List[dict]
