from typing import Dict
from ..models.database import Detection, Asset, Organization

class EnforcementService:
    @staticmethod
    def generate_dmca_letter(detection: Detection) -> str:
        asset = detection.asset
        org = asset.organization
        
        letter = f"""
DMCA Copyright Infringement Notice

Date: {detection.detected_at.strftime('%Y-%m-%d')}

To: {detection.platform.capitalize()} Legal Department

Subject: Copyright Infringement Notification

Dear Legal Department,

I am writing on behalf of {org.name}, the exclusive owner of certain intellectual property rights for the content described below.

Original Content: {asset.file_name}
Original URL: {asset.image_url}

Infringing Content:
URL: {detection.match_url}
Platform: {detection.platform}
Match Similarity: {detection.similarity_score * 100:.2f}%

We have a good faith belief that the use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.

The information in this notification is accurate, and under penalty of perjury, I am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.

Sincerely,

SportShield AI Enforcement Team
On behalf of {org.name}
"""
        return letter

enforcement_service = EnforcementService()
