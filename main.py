#!/usr/bin/env python3
"""
Simple Flask app that redirects to the development frontend
"""
from flask import Flask, redirect
import subprocess
import threading
import time
import os
from pathlib import Path

app = Flask(__name__)

# Start FastAPI backend
backend_dir = Path(__file__).parent / "backend"
frontend_dir = Path(__file__).parent / "frontend"

def start_backend():
    """Start the FastAPI backend server"""
    try:
        subprocess.Popen([
            "python", "-m", "uvicorn", "simple_main:app",
            "--host", "0.0.0.0", "--port", "8000"
        ], cwd=backend_dir)
        print("📡 FastAPI backend started on port 8000")
    except Exception as e:
        print(f"❌ Failed to start backend: {e}")

def start_frontend():
    """Start the React development server"""
    try:
        time.sleep(2)  # Wait for backend
        subprocess.Popen([
            "npm", "run", "dev", "--", "--port", "3000", "--host", "0.0.0.0"
        ], cwd=frontend_dir)
        print("📱 React frontend started on port 3000")
    except Exception as e:
        print(f"❌ Failed to start frontend: {e}")

# Start both servers
backend_thread = threading.Thread(target=start_backend, daemon=True)
frontend_thread = threading.Thread(target=start_frontend, daemon=True)

backend_thread.start()
frontend_thread.start()

@app.route('/')
def home():
    """Redirect to the React development server"""
    return redirect("http://localhost:3000")

@app.route('/health')
def health():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "backend": "http://localhost:8000",
        "frontend": "http://localhost:3000",
        "message": "EDSL Academic Review Simulator"
    }

if __name__ == '__main__':
    print("🎓 Academic Review Simulator v2.0 - EDSL Edition")
    print("📋 Main App: http://localhost:5000 (redirects to frontend)")
    print("📱 Frontend: http://localhost:3000")
    print("📡 Backend API: http://localhost:8000")
    print("🔑 Authentication: EDSL Expected Parrot")
    
    app.run(host='0.0.0.0', port=5000, debug=False)