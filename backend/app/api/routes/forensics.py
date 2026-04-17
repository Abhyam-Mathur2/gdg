from fastapi import APIRouter, Response
from ...services.forensics_service import forensics_service

router = APIRouter()

@router.get("/{detection_id}/heatmap")
async def get_heatmap(detection_id: str):
    image_bytes = forensics_service.generate_mock_heatmap(detection_id)
    return Response(content=image_bytes, media_type="image/png")
