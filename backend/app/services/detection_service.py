from typing import List, Tuple, Dict, Any
from ..models.database import Asset, Detection
from .fingerprint_service import fingerprint_service
from sqlalchemy.orm import Session
import uuid
import datetime
import os

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads")


class DetectionService:
    @staticmethod
    def search_similar_assets(
        db: Session,
        target_phash: str,
        target_dhash: str,
        target_ahash: str,
        target_color_hist: str = "",
        target_image_bytes: bytes = None,
        threshold: float = 0.70,
        exclude_asset_id: str = None
    ) -> List[Dict[str, Any]]:
        """Search for similar assets using tri-hash weighted scoring.

        Returns list of dicts with asset info and similarity details,
        sorted by combined score descending.
        """
        assets = db.query(Asset).all()
        results = []

        for asset in assets:
            if exclude_asset_id and asset.id == exclude_asset_id:
                continue

            if not asset.phash:
                continue

            # Calculate tri-hash similarity
            sim = fingerprint_service.calculate_tri_hash_similarity(
                target_phash, target_dhash, target_ahash,
                asset.phash, asset.dhash or "", asset.ahash or ""
            )

            color_sim = 0.0
            if target_color_hist and asset.color_histogram:
                color_sim = fingerprint_service.color_histogram_similarity(
                    target_color_hist, asset.color_histogram
                )

            pixel_sim = 0.0
            if target_image_bytes and asset.file_path and os.path.exists(asset.file_path):
                try:
                    with open(asset.file_path, "rb") as f:
                        asset_image_bytes = f.read()
                    pixel_sim = fingerprint_service.calculate_pixel_similarity(
                        target_image_bytes,
                        asset_image_bytes,
                    )
                except Exception:
                    pixel_sim = 0.0

            combined = sim["combined_score"]
            if target_image_bytes:
                combined = round(
                    (sim["combined_score"] * 0.45)
                    + (pixel_sim * 0.40)
                    + (color_sim * 0.15),
                    4,
                )
            elif color_sim > 0.0:
                combined = round((sim["combined_score"] * 0.85) + (color_sim * 0.15), 4)

            if combined >= threshold:
                results.append({
                    "asset": asset,
                    "combined_score": combined,
                    "phash_similarity": sim["phash_similarity"],
                    "dhash_similarity": sim["dhash_similarity"],
                    "ahash_similarity": sim["ahash_similarity"],
                    "color_similarity": color_sim,
                    "pixel_similarity": pixel_sim,
                    "match_type": fingerprint_service.classify_match_type(combined),
                })

        # Sort by combined score descending
        results.sort(key=lambda x: x["combined_score"], reverse=True)
        return results

    @staticmethod
    def create_detection_records(
        db: Session,
        results: List[Dict[str, Any]],
        source_url: str = "uploaded-for-comparison",
        suspect_image_bytes: bytes = None
    ) -> List[Detection]:
        """Create Detection records in the database for each match found."""
        detections = []

        suspect_path = None
        if suspect_image_bytes:
            suspect_filename = f"suspect_{uuid.uuid4()}.jpg"
            suspect_path = os.path.join(UPLOADS_DIR, suspect_filename)
            os.makedirs(UPLOADS_DIR, exist_ok=True)
            with open(suspect_path, "wb") as f:
                f.write(suspect_image_bytes)

        for result in results:
            asset = result["asset"]
            detection = Detection(
                id=str(uuid.uuid4()),
                asset_id=asset.id,
                match_url=source_url,
                platform="upload-scan",
                platform_icon="shield",
                similarity_score=result["combined_score"],
                match_type=result["match_type"],
                status="pending",
                detected_at=datetime.datetime.utcnow(),
                estimated_views=0,
                estimated_revenue_lost=0.0,
                suspect_image_path=suspect_path,
            )
            db.add(detection)
            detections.append(detection)

        db.commit()
        return detections


detection_service = DetectionService()
