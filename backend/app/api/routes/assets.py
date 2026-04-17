from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from ...db.database import get_db
from ...models.database import Asset, Organization
from ...services.fingerprint_service import fingerprint_service
import uuid

router = APIRouter()

@router.post("/upload")
async def upload_asset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Just grab first org for demo
    org = db.query(Organization).first()
    if not org:
        # Create one if not exists for demo
        org = Organization(name="Demo Sports Org")
        db.add(org)
        db.commit()
        db.refresh(org)
        
    contents = await file.read()
    
    # Generate fingerprints
    try:
        phash = fingerprint_service.generate_phash(contents)
        sift_features = fingerprint_service.generate_sift_features(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process image: {str(e)}")
    
    # Save to database
    asset = Asset(
        organization_id=org.id,
        file_name=file.filename,
        image_url=f"/storage/{file.filename}", # Mock URL
        phash=phash,
        sift_features=sift_features
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    
    return {
        "message": f"Asset {file.filename} uploaded and fingerprinted",
        "asset_id": str(asset.id),
        "phash": phash
    }

@router.get("/")
async def list_assets(db: Session = Depends(get_db)):
    assets = db.query(Asset).all()
    return [{"id": str(a.id), "name": a.file_name, "phash": a.phash} for a in assets]

@router.get("/{asset_id}")
async def get_asset(asset_id: str):
    return {"message": f"Get asset {asset_id}"}

@router.delete("/{asset_id}")
async def delete_asset(asset_id: str):
    return {"message": f"Delete asset {asset_id}"}

@router.post("/{asset_id}/re-scan")
async def rescan_asset(asset_id: str):
    return {"message": f"Rescan asset {asset_id}"}

@router.post("/{asset_id}/export-cert")
async def export_cert(asset_id: str):
    return {"message": f"Export cert for {asset_id}"}
