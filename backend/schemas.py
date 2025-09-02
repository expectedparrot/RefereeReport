from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    edsl_api_key: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime
    access_token: Optional[str] = None
    
    class Config:
        from_attributes = True

class ReviewSessionResponse(BaseModel):
    id: int
    title: str
    paper_filename: str
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class ReviewStatusResponse(BaseModel):
    status: str
    processing_stage: Optional[str] = None
    error_message: Optional[str] = None

class EDSLAuthRequest(BaseModel):
    api_key: str