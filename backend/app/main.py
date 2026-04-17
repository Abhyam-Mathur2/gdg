from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.routes import assets, fingerprint, detection, crawler, enforcement, forensics, allowlist, analytics, community, auth

app = FastAPI(title="SportShield AI", description="Intelligent Digital Sports Media Protection Platform")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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

@app.get("/")
async def root():
    return {"message": "Welcome to SportShield AI API"}
