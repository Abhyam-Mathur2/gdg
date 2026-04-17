from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...models.database import Organization

router = APIRouter()

@router.post("/register")
async def register(db: Session = Depends(get_db)):
    # Simple demo registration
    org = Organization(name="Demo Sports Org")
    db.add(org)
    db.commit()
    db.refresh(org)
    return {"message": "Register organization", "org_id": str(org.id)}

@router.get("/me")
async def get_me(db: Session = Depends(get_db)):
    # Just return first org as demo
    org = db.query(Organization).first()
    if not org:
        return {"message": "No organization found"}
    return {
        "id": str(org.id),
        "name": org.name,
        "verified": org.verified
    }
