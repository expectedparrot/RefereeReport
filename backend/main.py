from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
import uvicorn
import os
from pathlib import Path

# Import our modules
from database import engine, SessionLocal, Base
from models import User, ReviewSession
from schemas import UserCreate, UserLogin, UserResponse, ReviewSessionResponse, ReviewStatusResponse
from edsl_service import EDSLService
from auth import create_access_token, verify_token, get_current_user
import logging
from datetime import datetime
import uuid
import tempfile
import zipfile
from werkzeug.utils import secure_filename

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Academic Review Simulator API",
    description="AI-powered academic peer review simulation using EDSL",
    version="2.0.0"
)

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Upload configuration
UPLOAD_FOLDER = Path("uploads")
UPLOAD_FOLDER.mkdir(exist_ok=True)
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB
ALLOWED_EXTENSIONS = {".pdf"}

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def allowed_file(filename: str) -> bool:
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS

@app.get("/")
async def root():
    return {"message": "Academic Review Simulator API", "version": "2.0.0"}

@app.post("/api/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, db = Depends(get_db)):
    """Register a new user with EDSL integration"""
    
    # Check if user exists
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.email == user_data.email)
    ).first()
    
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username or email already registered"
        )
    
    # Create new user
    user = User(
        username=user_data.username,
        email=user_data.email,
        edsl_api_key=user_data.edsl_api_key or ""
    )
    user.set_password(user_data.password)
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create access token
    token = create_access_token(data={"sub": user.username, "user_id": user.id})
    
    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=user.created_at,
        access_token=token
    )

@app.post("/api/auth/login", response_model=UserResponse)
async def login(user_data: UserLogin, db = Depends(get_db)):
    """Login user and return access token"""
    
    user = db.query(User).filter(User.username == user_data.username).first()
    
    if not user or not user.check_password(user_data.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )
    
    # Create access token
    token = create_access_token(data={"sub": user.username, "user_id": user.id})
    
    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=user.created_at,
        access_token=token
    )

@app.get("/api/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return UserResponse(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        created_at=current_user.created_at
    )

@app.post("/api/edsl/authenticate")
async def authenticate_edsl(
    api_key: str = Form(...),
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Authenticate with EDSL using API key"""
    
    try:
        # Test EDSL authentication
        edsl_service = EDSLService(api_key)
        
        # Update user's API key
        current_user.edsl_api_key = api_key
        db.commit()
        
        return {"message": "EDSL authentication successful", "authenticated": True}
    
    except Exception as e:
        logger.error(f"EDSL authentication failed: {str(e)}")
        raise HTTPException(
            status_code=400,
            detail=f"EDSL authentication failed: {str(e)}"
        )

@app.post("/api/papers/upload", response_model=ReviewSessionResponse)
async def upload_paper(
    title: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Upload a paper for review"""
    
    # Validate file
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    if not allowed_file(file.filename):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Check file size
    file_content = await file.read()
    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 16MB)")
    
    # Generate unique filename
    filename = secure_filename(file.filename or "unknown.pdf")
    unique_filename = f"{uuid.uuid4()}_{filename}"
    file_path = UPLOAD_FOLDER / unique_filename
    
    # Save file
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    # Create review session
    review_session = ReviewSession(
        title=title,
        paper_filename=filename,
        paper_path=str(file_path),
        user_id=current_user.id,
        status="uploaded"
    )
    
    db.add(review_session)
    db.commit()
    db.refresh(review_session)
    
    return ReviewSessionResponse(
        id=review_session.id,
        title=review_session.title,
        paper_filename=review_session.paper_filename,
        status=review_session.status,
        created_at=review_session.created_at
    )

@app.post("/api/reviews/{session_id}/start")
async def start_review(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Start the review process for a paper"""
    
    review_session = db.query(ReviewSession).filter(
        ReviewSession.id == session_id,
        ReviewSession.user_id == current_user.id
    ).first()
    
    if not review_session:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    if not current_user.edsl_api_key:
        raise HTTPException(
            status_code=400,
            detail="EDSL API key required. Please authenticate with EDSL first."
        )
    
    try:
        # Initialize EDSL service
        edsl_service = EDSLService(current_user.edsl_api_key)
        
        # Update status
        review_session.status = "processing"
        review_session.processing_stage = "referee_reports"
        db.commit()
        
        # Generate referee reports
        logger.info(f"Starting referee report generation for session {session_id}")
        referee_reports = edsl_service.generate_referee_reports(review_session.paper_path)
        review_session.referee_reports = referee_reports
        review_session.processing_stage = "author_response"
        db.commit()
        
        # Generate author response
        logger.info(f"Starting author response generation for session {session_id}")
        author_response = edsl_service.generate_author_response(
            review_session.paper_path, 
            referee_reports
        )
        review_session.author_response = author_response
        review_session.processing_stage = "referee_rebuttals"
        db.commit()
        
        # Generate referee rebuttals
        logger.info(f"Starting referee rebuttal generation for session {session_id}")
        referee_rebuttals = edsl_service.generate_referee_rebuttals(
            referee_reports, 
            author_response
        )
        review_session.referee_rebuttals = referee_rebuttals
        
        # Mark as completed
        review_session.status = "completed"
        review_session.completed_at = datetime.utcnow()
        review_session.processing_stage = "completed"
        db.commit()
        
        logger.info(f"Review process completed for session {session_id}")
        return {"message": "Review process completed successfully", "status": "completed"}
        
    except Exception as e:
        logger.error(f"Error during review process for session {session_id}: {str(e)}")
        review_session.status = "error"
        review_session.error_message = str(e)
        db.commit()
        raise HTTPException(
            status_code=500,
            detail=f"Review process failed: {str(e)}"
        )

@app.get("/api/reviews/{session_id}/status", response_model=ReviewStatusResponse)
async def get_review_status(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get review status"""
    
    review_session = db.query(ReviewSession).filter(
        ReviewSession.id == session_id,
        ReviewSession.user_id == current_user.id
    ).first()
    
    if not review_session:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    return ReviewStatusResponse(
        status=review_session.status,
        processing_stage=review_session.processing_stage,
        error_message=review_session.error_message
    )

@app.get("/api/reviews/{session_id}", response_model=dict)
async def get_review_results(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get complete review results"""
    
    review_session = db.query(ReviewSession).filter(
        ReviewSession.id == session_id,
        ReviewSession.user_id == current_user.id
    ).first()
    
    if not review_session:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    return {
        "id": review_session.id,
        "title": review_session.title,
        "paper_filename": review_session.paper_filename,
        "status": review_session.status,
        "created_at": review_session.created_at,
        "completed_at": review_session.completed_at,
        "referee_reports": review_session.referee_reports,
        "author_response": review_session.author_response,
        "referee_rebuttals": review_session.referee_rebuttals,
        "processing_stage": review_session.processing_stage,
        "error_message": review_session.error_message
    }

@app.get("/api/reviews/{session_id}/download")
async def download_results(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Download review results as ZIP file"""
    
    review_session = db.query(ReviewSession).filter(
        ReviewSession.id == session_id,
        ReviewSession.user_id == current_user.id
    ).first()
    
    if not review_session or review_session.status != "completed":
        raise HTTPException(status_code=404, detail="Results not available")
    
    # Create temporary zip file
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.zip')
    
    with zipfile.ZipFile(temp_file.name, 'w') as zip_file:
        if review_session.referee_reports:
            zip_file.writestr('referee_reports.txt', review_session.referee_reports)
        if review_session.author_response:
            zip_file.writestr('author_response.txt', review_session.author_response)
        if review_session.referee_rebuttals:
            zip_file.writestr('referee_rebuttals.txt', review_session.referee_rebuttals)
    
    return FileResponse(
        temp_file.name,
        media_type='application/zip',
        filename=f"{review_session.title}_review_results.zip"
    )

@app.get("/api/reviews", response_model=list[ReviewSessionResponse])
async def get_user_sessions(
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get user's review sessions"""
    
    sessions = db.query(ReviewSession).filter(
        ReviewSession.user_id == current_user.id
    ).order_by(ReviewSession.created_at.desc()).all()
    
    return [
        ReviewSessionResponse(
            id=session.id,
            title=session.title,
            paper_filename=session.paper_filename,
            status=session.status,
            created_at=session.created_at,
            completed_at=session.completed_at
        )
        for session in sessions
    ]

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)