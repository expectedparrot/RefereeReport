#!/usr/bin/env python3
"""
Startup script for EDSL-based Academic Review Simulator
Uses simplified session-based authentication with Expected Parrot
"""
import os
import sys
import time
import subprocess
import threading
from pathlib import Path

def start_backend():
    """Start the simplified FastAPI backend server"""
    backend_dir = Path(__file__).parent / "backend"
    
    print("🚀 Starting EDSL FastAPI Backend on port 8000...")
    
    try:
        subprocess.run([
            sys.executable, "-m", "uvicorn", "simple_main:app",
            "--host", "0.0.0.0",
            "--port", "8000",
            "--reload"
        ], cwd=backend_dir)
    except KeyboardInterrupt:
        print("\n👋 Backend server stopped")

def start_frontend():
    """Start the React frontend development server"""
    frontend_dir = Path(__file__).parent / "frontend"
    
    print("🚀 Starting React Frontend on port 3000...")
    
    try:
        subprocess.run(["npm", "run", "dev"], cwd=frontend_dir)
    except KeyboardInterrupt:
        print("\n👋 Frontend server stopped")

if __name__ == "__main__":
    print("🎓 Academic Review Simulator v2.0 - EDSL Edition")
    print("=" * 60)
    print("📋 Backend API: http://localhost:8000")
    print("📋 API Docs: http://localhost:8000/docs")
    print("📋 Frontend: http://localhost:3000")
    print("=" * 60)
    print("🔑 Authentication: Expected Parrot API Key")
    print("💡 Get your free API key at: https://expectedparrot.com")
    print("=" * 60)
    print()
    
    # Create upload directory if it doesn't exist
    uploads_dir = Path(__file__).parent / "backend" / "uploads"
    uploads_dir.mkdir(exist_ok=True)
    
    try:
        # Start backend in a separate thread
        backend_thread = threading.Thread(target=start_backend, daemon=True)
        backend_thread.start()
        
        # Give backend time to start
        time.sleep(3)
        
        # Start frontend (this will block)
        start_frontend()
        
    except KeyboardInterrupt:
        print("\n👋 Shutting down Academic Review Simulator...")
        sys.exit(0)