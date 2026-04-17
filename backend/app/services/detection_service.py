from typing import List, Tuple
from ..models.database import Asset
from .fingerprint_service import fingerprint_service
from sqlalchemy.orm import Session

class DetectionService:
    @staticmethod
    def search_similar_assets(db: Session, target_phash: str, threshold: float = 0.8) -> List[Tuple[Asset, float]]:
        assets = db.query(Asset).all()
        results = []
        
        for asset in assets:
            similarity = fingerprint_service.calculate_similarity(target_phash, asset.phash)
            if similarity >= threshold:
                results.append((asset, similarity))
        
        # Sort by similarity descending
        results.sort(key=lambda x: x[1], reverse=True)
        return results

detection_service = DetectionService()
