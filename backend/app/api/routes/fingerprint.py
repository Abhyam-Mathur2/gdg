from fastapi import APIRouter

router = APIRouter()

@router.post("/generate")
async def generate_fingerprint():
    return {"message": "Generate fingerprint"}

@router.post("/compare")
async def compare_fingerprint():
    return {"message": "Compare fingerprints"}
