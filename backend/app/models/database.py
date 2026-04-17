from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, Float, JSON, Table
from sqlalchemy.orm import relationship, declarative_base
import uuid
import datetime

Base = declarative_base()

class Organization(Base):
    __tablename__ = "organizations"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    verified = Column(Boolean, default=False)
    logo_url = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    assets = relationship("Asset", back_populates="organization")
    authorized_sources = relationship("AuthorizedSource", back_populates="organization")

class Asset(Base):
    __tablename__ = "assets"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String, ForeignKey("organizations.id"))
    file_name = Column(String, nullable=False)
    image_url = Column(String, nullable=False)
    file_size = Column(Integer)
    
    # Fingerprints
    phash = Column(String, unique=True, index=True)
    dhash = Column(String)
    ahash = Column(String)
    sift_features = Column(JSON)
    color_histogram = Column(String)
    audio_hash = Column(String)
    
    # Provenance
    merkle_root = Column(String)
    blockchain_tx = Column(String)
    ownership_proof = Column(String)
    
    # Metadata
    duration = Column(Integer)
    resolution = Column(String)
    codec = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    organization = relationship("Organization", back_populates="assets")
    detections = relationship("Detection", back_populates="asset")

class Detection(Base):
    __tablename__ = "detections"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    asset_id = Column(String, ForeignKey("assets.id", ondelete="CASCADE"))
    
    match_url = Column(String, nullable=False)
    platform = Column(String)
    detected_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    similarity_score = Column(Float, nullable=False)
    match_type = Column(String)
    confidence_level = Column(Float)
    
    heatmap_image_url = Column(String)
    matching_regions = Column(JSON)
    
    status = Column(String, default="pending")
    dmca_generated_at = Column(DateTime)
    removal_verified_at = Column(DateTime)
    notes = Column(String)
    
    reported_by_user = Column(Boolean, default=False)
    community_votes = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    asset = relationship("Asset", back_populates="detections")

class AuthorizedSource(Base):
    __tablename__ = "authorized_sources"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String, ForeignKey("organizations.id"))
    source_url = Column(String, nullable=False)
    source_type = Column(String)
    similarity_tolerance = Column(Float, default=0.2)
    verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    organization = relationship("Organization", back_populates="authorized_sources")

class CrawlLog(Base):
    __tablename__ = "crawl_logs"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String, ForeignKey("organizations.id"))
    crawl_date = Column(DateTime, default=datetime.datetime.utcnow)
    platforms_scanned = Column(JSON) # Use JSON instead of ARRAY
    total_items_scanned = Column(Integer)
    new_matches_found = Column(Integer)
    crawl_duration = Column(Integer)  # Seconds
    status = Column(String)  # "success", "partial_failure", "failure"

class EnforcementAction(Base):
    __tablename__ = "enforcement_actions"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    detection_id = Column(String, ForeignKey("detections.id"))
    action_type = Column(String)  # "dmca_letter", "platform_report", "cease_desist"
    generated_at = Column(DateTime, default=datetime.datetime.utcnow)
    sent_to = Column(String)
    status = Column(String)  # "draft", "sent", "acknowledged", "resolved"
    removal_deadline = Column(DateTime)
    evidence_package = Column(JSON)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class RevenueAnalytics(Base):
    __tablename__ = "revenue_analytics"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String, ForeignKey("organizations.id"))
    detection_id = Column(String, ForeignKey("detections.id"))
    estimated_views = Column(Integer)
    estimated_cpm = Column(Float)
    estimated_revenue_lost = Column(Float)
    recovery_status = Column(String)  # "not_recovered", "partial", "full"
    actual_revenue_recovered = Column(Float, default=0)
    recovery_date = Column(DateTime)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class CommunityReport(Base):
    __tablename__ = "community_reports"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    reported_by_user_id = Column(String)  # Optional
    organization_id = Column(String, ForeignKey("organizations.id"))
    url = Column(String, nullable=False)
    description = Column(String)
    status = Column(String)  # "pending_verification", "matched", "no_match", "false_positive"
    matching_asset_id = Column(String, ForeignKey("assets.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
