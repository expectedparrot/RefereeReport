#!/usr/bin/env python3
"""
Start script for the Academic Review Simulator FastAPI backend
"""
import os
import sys
from pathlib import Path

# Add backend directory to Python path
backend_dir = Path(__file__).parent / "backend"
sys.path.insert(0, str(backend_dir))

# Set environment variables
os.environ.setdefault("DATABASE_URL", "sqlite:///./academic_review.db")
os.environ.setdefault("SECRET_KEY", "your-secret-key-change-in-production")

if __name__ == "__main__":
    import uvicorn
    
    # Change to backend directory
    os.chdir(backend_dir)
    
    print("🚀 Starting Academic Review Simulator FastAPI Backend...")
    print("📋 Backend will be available at: http://localhost:8000")
    print("📋 API Documentation: http://localhost:8000/docs")
    print("📋 Alternative docs: http://localhost:8000/redoc")
    print()
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=[str(backend_dir)]
    )