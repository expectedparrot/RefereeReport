from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    edsl_api_key = Column(String(256))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationship to review sessions
    review_sessions = relationship("ReviewSession", back_populates="user", cascade="all, delete-orphan")
    
    def set_password(self, password: str):
        """Hash and set password"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password: str) -> bool:
        """Check if provided password matches hash"""
        return check_password_hash(str(self.password_hash), password)

class ReviewSession(Base):
    __tablename__ = "review_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    paper_filename = Column(String(200), nullable=False)
    paper_path = Column(String(500), nullable=False)
    status = Column(String(50), default="uploaded")  # uploaded, processing, completed, error
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Foreign key to user
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Review content
    referee_reports = Column(Text, nullable=True)
    author_response = Column(Text, nullable=True)
    referee_rebuttals = Column(Text, nullable=True)
    
    # Processing metadata
    error_message = Column(Text, nullable=True)
    processing_stage = Column(String(100), nullable=True)  # referee_reports, author_response, referee_rebuttals
    
    # Relationship to user
    user = relationship("User", back_populates="review_sessions")