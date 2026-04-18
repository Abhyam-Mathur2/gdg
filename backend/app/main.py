import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .api.routes import assets, fingerprint, detection, crawler, enforcement, forensics, allowlist, analytics, community, auth
from .db.database import engine
from .db.init_db import init_db
from .models.database import Base, Organization
from .db.database import SessionLocal

app = FastAPI(
    title="SportShield AI",
    description="Intelligent Digital Sports Media Protection Platform",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads directory exists
UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

# Mount uploads as static files
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(assets.router, prefix="/api/assets", tags=["assets"])
app.include_router(fingerprint.router, prefix="/api/fingerprint", tags=["fingerprint"])
app.include_router(detection.router, prefix="/api/detect", tags=["detection"])
app.include_router(crawler.router, prefix="/api/crawler", tags=["crawler"])
app.include_router(enforcement.router, prefix="/api/enforcement", tags=["enforcement"])
app.include_router(forensics.router, prefix="/api/forensics", tags=["forensics"])
app.include_router(allowlist.router, prefix="/api/allowlist", tags=["allowlist"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(community.router, prefix="/api/community", tags=["community"])


@app.on_event("startup")
async def startup_event():
    """Initialize database tables and create demo organization on startup."""
    print("\n" + "=" * 60)
    print("  [*] SportShield AI -- Starting Up")
    print("=" * 60)

    # Create all tables and add any missing columns for existing SQLite databases
    init_db()
    print("  [OK] Database tables created/verified")

    # Create demo org if it doesn't exist
    db = SessionLocal()
    try:
        org = db.query(Organization).first()
        if not org:
            org = Organization(name="Demo Sports Org")
            db.add(org)
            db.commit()
            print("  [OK] Demo organization created: 'Demo Sports Org'")
        else:
            print(f"  [OK] Organization loaded: '{org.name}'")
    finally:
        db.close()

    print(f"  [OK] Uploads directory: {UPLOADS_DIR}")
    print("  [>>] API running at: http://localhost:8000")
    print("  [>>] Docs available at: http://localhost:8000/docs")
    print("=" * 60 + "\n")


@app.get("/")
async def root():
    return {
        "message": "Welcome to SportShield AI API",
        "version": "1.0.0",
        "docs": "/docs"
    }
