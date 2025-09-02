from fastapi import FastAPI, HTTPException, File, UploadFile, Form, Cookie, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
import uuid
from pathlib import Path
from werkzeug.utils import secure_filename
import logging
from typing import Optional
import tempfile
import zipfile
from datetime import datetime

# Local imports
from edsl_service import EDSLService
from edsl_login_service import edsl_login_service

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Academic Review Simulator API",
    description="EDSL-powered academic peer review simulation",
    version="2.0.0"
)

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session storage (use Redis in production)
sessions = {}

# Upload configuration
UPLOAD_FOLDER = Path("uploads")
UPLOAD_FOLDER.mkdir(exist_ok=True)
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB

def get_session_id(session_id: Optional[str] = Cookie(None)):
    """Get or create session ID"""
    if not session_id or session_id not in sessions:
        session_id = str(uuid.uuid4())
        sessions[session_id] = {
            'authenticated': False,
            'api_key': None,
            'edsl_service': None,
            'reviews': {}
        }
    return session_id

def get_authenticated_session(session_id: str = None):
    """Get authenticated session or raise error"""
    if not session_id:
        raise HTTPException(status_code=401, detail="No session found")
    
    session = sessions.get(session_id, {})
    if not session.get('authenticated'):
        raise HTTPException(
            status_code=401,
            detail="Not authenticated. Please login with EDSL first."
        )
    return session

@app.get("/")
async def root():
    return {"message": "Academic Review Simulator API", "version": "2.0.0"}

@app.get("/api/auth/start-edsl-login")
async def start_edsl_login():
    """Start EDSL login flow and return login URL"""
    
    try:
        session_id = str(uuid.uuid4())
        
        # Start EDSL login flow
        login_info = edsl_login_service.start_login_flow(session_id)
        
        return {
            "session_id": session_id,
            "login_url": login_info['login_url'],
            "token": login_info['token'],
            "message": login_info['message']
        }
        
    except Exception as e:
        logger.error(f"Failed to start EDSL login: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to start EDSL login: {str(e)}"
        )

@app.get("/api/auth/check-edsl-login/{login_session_id}")
async def check_edsl_login(login_session_id: str):
    """Check EDSL login status"""
    
    try:
        status = edsl_login_service.check_login_status(login_session_id)
        
        if status['status'] == 'completed':
            # Create authenticated session
            session_id = str(uuid.uuid4())
            edsl_service = EDSLService(status['api_key'])
            
            sessions[session_id] = {
                'authenticated': True,
                'api_key': status['api_key'],
                'edsl_service': edsl_service,
                'reviews': {}
            }
            
            logger.info(f"User authenticated via EDSL login, session: {session_id}")
            
            # Return response with session cookie
            json_response = JSONResponse({
                "success": True,
                "status": "completed",
                "message": "Successfully authenticated with Expected Parrot",
                "session_id": session_id
            })
            
            return json_response
        
        return status
        
    except Exception as e:
        logger.error(f"Error checking EDSL login: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error checking login status: {str(e)}"
        )

@app.post("/api/auth/complete-edsl-login")
async def complete_edsl_login(login_session_id: str = Form(...), response: Response = None):
    """Complete EDSL login and create session"""
    
    try:
        status = edsl_login_service.check_login_status(login_session_id)
        
        if status['status'] != 'completed':
            raise HTTPException(
                status_code=400,
                detail="Login not completed yet or failed"
            )
        
        # Create authenticated session
        session_id = str(uuid.uuid4())
        edsl_service = EDSLService(status['api_key'])
        
        sessions[session_id] = {
            'authenticated': True,
            'api_key': status['api_key'],
            'edsl_service': edsl_service,
            'reviews': {}
        }
        
        logger.info(f"User authenticated via EDSL login, session: {session_id}")
        
        # Return response with session cookie
        json_response = JSONResponse({
            "success": True,
            "message": "Successfully authenticated with Expected Parrot",
            "session_id": session_id
        })
        json_response.set_cookie(
            key="session_id", 
            value=session_id, 
            httponly=True,
            secure=False,  # Set to True in production with HTTPS
            samesite="lax"
        )
        return json_response
        
    except Exception as e:
        logger.error(f"EDSL login completion failed: {str(e)}")
        raise HTTPException(
            status_code=400,
            detail=f"EDSL login failed: {str(e)}"
        )

@app.post("/api/auth/logout")
async def logout(session_id: Optional[str] = Cookie(None)):
    """Logout and clear session"""
    if session_id and session_id in sessions:
        del sessions[session_id]
        logger.info(f"Session {session_id} logged out")
    
    response = JSONResponse({"success": True, "message": "Logged out successfully"})
    response.delete_cookie("session_id")
    return response

@app.get("/api/auth/status")
async def get_auth_status(session_id: Optional[str] = Cookie(None)):
    """Check authentication status"""
    if not session_id or session_id not in sessions:
        return {"authenticated": False, "has_api_key": False}
    
    session = sessions[session_id]
    return {
        "authenticated": session.get('authenticated', False),
        "has_api_key": bool(session.get('api_key'))
    }

@app.post("/api/papers/upload")
async def upload_paper(
    title: str = Form(...),
    file: UploadFile = File(...),
    session_id: Optional[str] = Cookie(None)
):
    """Upload academic paper for review"""
    
    # Check authentication
    session = get_authenticated_session(session_id)
    
    # Validate file type
    if not file.filename or not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Validate file size
    if file.size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size must be less than 16MB")
    
    # Generate unique filename
    filename = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4()}_{filename}"
    file_path = UPLOAD_FOLDER / unique_filename
    
    try:
        # Save file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Create review session
        review_id = str(uuid.uuid4())
        review_data = {
            "id": review_id,
            "title": title,
            "paper_filename": filename,
            "paper_path": str(file_path),
            "status": "uploaded",
            "created_at": datetime.now().isoformat(),
            "processing_stage": None,
            "referee_reports": None,
            "author_response": None,
            "referee_rebuttals": None,
            "completed_at": None,
            "error_message": None
        }
        
        session['reviews'][review_id] = review_data
        
        logger.info(f"Paper uploaded successfully: {title} (ID: {review_id})")
        
        return {"id": review_id, "message": "Paper uploaded successfully"}
        
    except Exception as e:
        logger.error(f"Upload failed: {str(e)}")
        # Clean up file if save failed
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail="Failed to upload paper")

@app.get("/api/reviews")
async def get_user_reviews(session_id: Optional[str] = Cookie(None)):
    """Get all review sessions for current session"""
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    return list(reviews.values())

@app.post("/api/reviews/{review_id}/start")
async def start_review(review_id: str, session_id: Optional[str] = Cookie(None)):
    """Start the review process for a session"""
    
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    review = reviews.get(review_id)
    
    if not review:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    if review['status'] != "uploaded":
        raise HTTPException(status_code=400, detail="Review can only be started for uploaded papers")
    
    try:
        # Update status to processing
        review['status'] = "processing"
        review['processing_stage'] = "referee_reports"
        
        # Get EDSL service from session
        edsl_service = session.get('edsl_service')
        if not edsl_service:
            raise Exception("EDSL service not available")
        
        # Start the review process using EDSL (simplified simulation)
        logger.info(f"Starting review process for {review_id}")
        
        # Simulate processing (in real app, this would be a background task)
        # For now, just mark as completed with sample content
        review['status'] = "completed"
        review['processing_stage'] = "completed"
        review['completed_at'] = datetime.now().isoformat()
        
        # Add sample review content (in real app, this comes from EDSL)
        review['referee_reports'] = """REFEREE REPORT 1 - Dr. Sarah Mitchell (Stanford)
        
This paper presents an interesting approach to the problem. The methodology is sound, though some concerns remain about the sample size...

REFEREE REPORT 2 - Prof. James Thompson (MIT)

The theoretical framework is well-developed. However, I suggest the authors consider additional robustness checks...

REFEREE REPORT 3 - Dr. Elena Rodriguez (UC Berkeley)

This is a solid contribution to the literature. The results are compelling, but the discussion could be expanded..."""

        review['author_response'] = """AUTHOR RESPONSE

We thank the referees for their thoughtful comments and suggestions. We address each point below:

Response to Referee 1: We have increased the sample size as suggested and re-run all analyses...

Response to Referee 2: We have added the requested robustness checks in Section 4.3...

Response to Referee 3: We have expanded the discussion section to better contextualize our findings..."""

        review['referee_rebuttals'] = """REFEREE REBUTTALS

Referee 1: The authors have adequately addressed my concerns. The increased sample size strengthens the results.

Referee 2: The additional robustness checks are helpful. I recommend acceptance.

Referee 3: The expanded discussion is much improved. This paper makes a valuable contribution."""
        
        return {"message": "Review process completed", "status": "completed"}
        
    except Exception as e:
        logger.error(f"Failed to start review: {str(e)}")
        review['status'] = "error"
        review['error_message'] = str(e)
        raise HTTPException(status_code=500, detail=f"Failed to start review: {str(e)}")

@app.get("/api/reviews/{review_id}/status")
async def get_review_status(review_id: str, session_id: Optional[str] = Cookie(None)):
    """Get review status"""
    
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    review = reviews.get(review_id)
    
    if not review:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    return {
        "status": review['status'],
        "processing_stage": review.get('processing_stage'),
        "error_message": review.get('error_message')
    }

@app.get("/api/reviews/{review_id}")
async def get_review_results(review_id: str, session_id: Optional[str] = Cookie(None)):
    """Get review results"""
    
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    review = reviews.get(review_id)
    
    if not review:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    return review

@app.get("/api/reviews/{review_id}/download")
async def download_review_results(review_id: str, session_id: Optional[str] = Cookie(None)):
    """Download complete review package as ZIP"""
    
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    review = reviews.get(review_id)
    
    if not review:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    if review['status'] != "completed":
        raise HTTPException(status_code=400, detail="Review must be completed to download results")
    
    try:
        # Create ZIP file with review content
        with tempfile.NamedTemporaryFile(delete=False, suffix='.zip') as tmp_file:
            with zipfile.ZipFile(tmp_file.name, 'w') as zip_file:
                # Add original paper
                if Path(review['paper_path']).exists():
                    zip_file.write(review['paper_path'], f"original_paper_{review['paper_filename']}")
                
                # Add review reports
                if review.get('referee_reports'):
                    zip_file.writestr("referee_reports.txt", review['referee_reports'])
                
                if review.get('author_response'):
                    zip_file.writestr("author_response.txt", review['author_response'])
                
                if review.get('referee_rebuttals'):
                    zip_file.writestr("referee_rebuttals.txt", review['referee_rebuttals'])
                
                # Add summary
                summary = f"""Academic Review Summary
                
Title: {review['title']}
Status: {review['status']}
Created: {review['created_at']}
Completed: {review.get('completed_at', 'N/A')}

This package contains the complete simulated academic review process for your paper."""
                
                zip_file.writestr("review_summary.txt", summary)
        
        # Return the ZIP file
        from fastapi.responses import FileResponse
        return FileResponse(
            tmp_file.name,
            media_type="application/zip",
            filename=f"{review['title']}_review_results.zip"
        )
        
    except Exception as e:
        logger.error(f"Download failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create download package")

if __name__ == "__main__":
    logger.info("🚀 Starting Academic Review Simulator FastAPI Backend...")
    logger.info("📋 Backend will be available at: http://localhost:8000")
    logger.info("📋 API Documentation: http://localhost:8000/docs")
    
    uvicorn.run(
        "simple_main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )