from fastapi import APIRouter

router = APIRouter()

@router.post("/add")
async def add_to_allowlist():
    return {"message": "Add to allowlist"}

@router.get("/")
async def list_allowlist():
    return {"message": "List allowlist"}

@router.delete("/{allowlist_id}")
async def remove_from_allowlist(allowlist_id: str):
    return {"message": f"Remove from allowlist {allowlist_id}"}
