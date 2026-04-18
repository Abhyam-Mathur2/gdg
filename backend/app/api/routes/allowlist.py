import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...models.database import AuthorizedSource, Organization

router = APIRouter()


class AllowlistAddRequest(BaseModel):
    url: str
    source_type: str = "website"


@router.post("/add")
async def add_to_allowlist(request: AllowlistAddRequest, db: Session = Depends(get_db)):
    """Add a URL to the allowlist."""
    org = db.query(Organization).first()
    if not org:
        raise HTTPException(status_code=404, detail="No organization found")

    source = AuthorizedSource(
        id=str(uuid.uuid4()),
        organization_id=org.id,
        source_url=request.url,
        source_type=request.source_type,
        verified=True
    )
    db.add(source)
    db.commit()
    db.refresh(source)

    return {
        "id": source.id,
        "url": source.source_url,
        "source_type": source.source_type,
        "message": "Added to allowlist"
    }


@router.get("/")
async def list_allowlist(db: Session = Depends(get_db)):
    """List all allowlisted sources."""
    org = db.query(Organization).first()
    if not org:
        return []

    sources = db.query(AuthorizedSource).filter(
        AuthorizedSource.organization_id == org.id
    ).all()

    return [
        {
            "id": s.id,
            "url": s.source_url,
            "source_type": s.source_type,
            "verified": s.verified,
            "created_at": s.created_at.isoformat() if s.created_at else None
        }
        for s in sources
    ]


@router.delete("/{allowlist_id}")
async def remove_from_allowlist(allowlist_id: str, db: Session = Depends(get_db)):
    """Remove a source from the allowlist."""
    source = db.query(AuthorizedSource).filter(AuthorizedSource.id == allowlist_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Allowlist entry not found")

    db.delete(source)
    db.commit()

    return {"message": "Removed from allowlist", "id": allowlist_id}
