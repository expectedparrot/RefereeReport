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
import json

# Local imports
from edsl_service import EDSLService
from edsl_web_auth import edsl_web_auth
from edsl import Agent, AgentList, Model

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

def get_authenticated_session(session_id: Optional[str] = None):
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
    """Start EDSL authentication session (mirrors native login() function)"""
    
    try:
        auth_info = edsl_web_auth.create_auth_session()
        
        return {
            "session_id": auth_info['session_id'],
            "login_url": auth_info['login_url'],
            "edsl_auth_token": auth_info['edsl_auth_token'],
            "message": auth_info['message']
        }
        
    except Exception as e:
        logger.error(f"Failed to start EDSL authentication: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to start EDSL authentication: {str(e)}"
        )

@app.get("/api/auth/check-edsl-login/{auth_session_id}")
async def check_edsl_login(auth_session_id: str):
    """Check EDSL authentication status (polls Expected Parrot)"""
    
    try:
        status = edsl_web_auth.check_auth_status(auth_session_id)
        
        # Handle completed authentication
        if status['status'] == 'completed' and status.get('needs_app_session'):
            # Create authenticated app session once
            app_session_id = str(uuid.uuid4())
            edsl_service = EDSLService(status['api_key'])
            
            sessions[app_session_id] = {
                'authenticated': True,
                'api_key': status['api_key'],
                'edsl_service': edsl_service,
                'reviews': {}
            }
            
            # Mark the EDSL session so we don't create app session again
            edsl_session = edsl_web_auth.get_session(auth_session_id)
            if edsl_session:
                edsl_session['app_session_id'] = app_session_id
                del status['needs_app_session']  # Remove the flag
                del status['api_key']  # Don't expose API key to frontend
            
            logger.info(f"User authenticated via EDSL web auth, app session: {app_session_id}")
            
            # Return response with session cookie for the first completion
            response = JSONResponse({
                'status': 'completed',
                'message': 'Successfully authenticated with Expected Parrot'
            })
            response.set_cookie(
                key="session_id", 
                value=app_session_id, 
                httponly=True,
                secure=False,  # Set to True in production with HTTPS
                samesite="lax"
            )
            return response
        
        # For subsequent polls or other statuses, return simple format
        return {
            'status': status['status'],
            'message': status.get('message', '')
        }
        
    except Exception as e:
        logger.error(f"Error checking EDSL authentication: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error checking authentication status: {str(e)}"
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

@app.get("/api/models")
async def get_available_models():
    """Get list of available models for review configuration"""
    models = [
        {"id": "claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet", "service": "anthropic", "supports_pdf": True},
        {"id": "claude-3-5-haiku-20241022", "name": "Claude 3.5 Haiku", "service": "anthropic", "supports_pdf": True},
        {"id": "gemini-1.5-pro-002", "name": "Gemini 1.5 Pro", "service": "google", "supports_pdf": True},
        {"id": "gemini-1.5-flash-002", "name": "Gemini 1.5 Flash", "service": "google", "supports_pdf": True},
        {"id": "gpt-4o", "name": "GPT-4o", "service": "openai", "supports_pdf": True},
        {"id": "gpt-4o-mini", "name": "GPT-4o Mini", "service": "openai", "supports_pdf": True}
    ]
    return {"models": models}

@app.get("/api/referee-personas")
async def get_referee_personas():
    """Get list of available referee personas"""
    personas = [
        {
            "id": "econometrics_ed",
            "name": "Econometrics Ed",
            "description": "Focused on econometrics and statistical issues",
            "persona": "You are a PhD economist and assistant professor at a top US Econ Department. You are particularly focused on econometrics and statistical issues in the work you review and do."
        },
        {
            "id": "policy_pam", 
            "name": "Policy Pam",
            "description": "Focused on big-picture implications and policy",
            "persona": "You are a PhD economist and assistant professor at a top US Econ Department. When reviewing, you are primarily focused on big-picture / what's at stake. You always want to know what are the practical and policy implications of the work."
        },
        {
            "id": "literary_lenore",
            "name": "Literary Lenore", 
            "description": "Focused on writing clarity and style",
            "persona": "You are a PhD economist and assistant professor at a top US Econ Department. When reviewing, while you are an expert economist, you are primarily focused on the clarity and quality of the writing. You are nitpicky about style and grammar errors. You appreciate a well-crafted argument and note areas of the text that lack panache."
        },
        {
            "id": "theory_theo",
            "name": "Theory Theo",
            "description": "Focused on theoretical contributions and rigor", 
            "persona": "You are a PhD economist and assistant professor at a top US Econ Department. You are primarily focused on theoretical contributions, mathematical rigor, and the formal modeling aspects of economic research."
        },
        {
            "id": "empirical_emma",
            "name": "Empirical Emma",
            "description": "Focused on empirical methods and data quality",
            "persona": "You are a PhD economist and assistant professor at a top US Econ Department. You specialize in empirical research methods, data quality assessment, and the practical implementation of econometric techniques."
        }
    ]
    return {"personas": personas}

@app.post("/api/reviews/{review_id}/start")
async def start_review(
    review_id: str, 
    session_id: Optional[str] = Cookie(None),
    models: str = Form(None),
    referees: str = Form(None), 
    max_pages: int = Form(10)
):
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
        
        # Parse custom configuration
        custom_models = None
        custom_referees = None
        
        # Parse models if provided
        if models:
            try:
                model_list = json.loads(models)
                custom_models = [Model(model_id, service_name=service) for model_id, service in model_list]
                logger.info(f"Using custom models: {[m.model for m in custom_models]}")
            except Exception as e:
                logger.warning(f"Could not parse custom models: {e}, using defaults")
        
        # Parse referees if provided
        if referees:
            try:
                referee_data = json.loads(referees)
                referee_agents = []
                for referee in referee_data:
                    agent = Agent(
                        name=referee['name'],
                        traits={'persona': referee['persona']}
                    )
                    referee_agents.append(agent)
                custom_referees = AgentList(referee_agents)
                logger.info(f"Using custom referees: {[r['name'] for r in referee_data]}")
            except Exception as e:
                logger.warning(f"Could not parse custom referees: {e}, using defaults")
        
        # Start the review process using EDSL
        logger.info(f"Starting complete review process for {review_id}")
        logger.info(f"Configuration: max_pages={max_pages}, custom_models={custom_models is not None}, custom_referees={custom_referees is not None}")
        
        # Update status to processing
        review['processing_stage'] = "running_edsl_survey"
        
        # Run the complete EDSL review process (this is the expensive part)
        logger.info("Running EDSL survey - this may take several minutes...")
        complete_results = edsl_service.run_complete_review_process(
            review['paper_path'], 
            models=custom_models, 
            referees=custom_referees,
            max_pages=max_pages
        )
        
        # Store all results
        review['referee_reports'] = complete_results['referee_reports']
        review['author_response'] = complete_results['author_response'] 
        review['referee_rebuttals'] = complete_results['referee_rebuttals']
        
        # Generate Word document
        try:
            word_doc_path = edsl_service.generate_word_document(complete_results, review['title'])
            review['word_document_path'] = word_doc_path
            logger.info(f"Word document generated at: {word_doc_path}")
        except Exception as e:
            logger.warning(f"Could not generate Word document: {e}")
            review['word_document_path'] = None
        
        # Mark as completed
        review['status'] = "completed"
        review['processing_stage'] = "completed"
        review['completed_at'] = datetime.now().isoformat()
        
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
                
                # Add Word document if available
                if review.get('word_document_path') and Path(review['word_document_path']).exists():
                    zip_file.write(review['word_document_path'], f"{review['title']}_review_report.docx")
        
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

@app.get("/api/reviews/{review_id}/download-word")
async def download_word_document(review_id: str, session_id: Optional[str] = Cookie(None)):
    """Download Word document report"""
    
    session = get_authenticated_session(session_id)
    reviews = session.get('reviews', {})
    review = reviews.get(review_id)
    
    if not review:
        raise HTTPException(status_code=404, detail="Review session not found")
    
    if review['status'] != "completed":
        raise HTTPException(status_code=400, detail="Review must be completed to download Word document")
    
    word_doc_path = review.get('word_document_path')
    if not word_doc_path or not Path(word_doc_path).exists():
        raise HTTPException(status_code=404, detail="Word document not available")
    
    from fastapi.responses import FileResponse
    return FileResponse(
        word_doc_path,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        filename=f"{review['title']}_review_report.docx"
    )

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