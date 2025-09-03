#!/usr/bin/env python3
"""
Flask app that serves React frontend and proxies API to FastAPI backend
"""
from flask import Flask, send_from_directory, request, Response
import requests
import subprocess
import threading
import time
import os
from pathlib import Path

app = Flask(__name__)

# Paths
backend_dir = Path(__file__).parent / "backend"
frontend_dir = Path(__file__).parent / "frontend"
dist_dir = frontend_dir / "dist"

def start_backend():
    """Start the FastAPI backend server"""
    try:
        subprocess.Popen([
            "python", "-m", "uvicorn", "simple_main:app",
            "--host", "127.0.0.1", "--port", "8000"
        ], cwd=backend_dir)
        print("📡 FastAPI backend started on port 8000")
    except Exception as e:
        print(f"❌ Failed to start backend: {e}")

# Start backend server
backend_thread = threading.Thread(target=start_backend, daemon=True)
backend_thread.start()
time.sleep(2)  # Give backend time to start

# Serve static files from React build
@app.route('/static/<path:filename>')
def serve_static(filename):
    """Serve React static files"""
    return send_from_directory(dist_dir / "static", filename)

# Serve assets
@app.route('/assets/<path:filename>')
def serve_assets(filename):
    """Serve React assets"""
    return send_from_directory(dist_dir / "assets", filename)

# API proxy to FastAPI backend
@app.route('/api/<path:path>', methods=['GET', 'POST', 'PUT', 'DELETE', 'PATCH'])
def proxy_api(path):
    """Proxy API calls to FastAPI backend"""
    try:
        backend_url = f"http://127.0.0.1:8000/api/{path}"
        
        # Forward request to backend
        response = requests.request(
            method=request.method,
            url=backend_url,
            headers={key: value for key, value in request.headers if key.lower() != 'host'},
            data=request.get_data(),
            params=request.args,
            cookies=request.cookies,
            allow_redirects=False,
            timeout=30
        )
        
        # Create Flask response
        flask_response = Response(
            response.content,
            status=response.status_code,
            headers=dict(response.headers)
        )
        
        # Forward Set-Cookie headers
        for header_name, header_value in response.headers.items():
            if header_name.lower() == 'set-cookie':
                flask_response.headers.add(header_name, header_value)
        
        return flask_response
        
    except requests.exceptions.ConnectionError:
        return {"error": "Backend not ready. Please wait a moment."}, 503
    except Exception as e:
        return {"error": f"Backend error: {str(e)}"}, 500

# Serve React app for all other routes (client-side routing)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    """Serve React app"""
    try:
        # Check if it's a static file
        if path and (dist_dir / path).exists() and (dist_dir / path).is_file():
            return send_from_directory(dist_dir, path)
        
        # For all other routes, serve index.html (React Router handles client-side routing)
        if (dist_dir / "index.html").exists():
            return send_from_directory(dist_dir, "index.html")
        else:
            return """
            <html>
                <head><title>Building...</title></head>
                <body>
                    <h1>🔨 Building Academic Review Simulator...</h1>
                    <p>The React app is building. Please wait a moment and refresh.</p>
                    <script>setTimeout(() => location.reload(), 5000);</script>
                </body>
            </html>
            """
    except Exception as e:
        return f"Error serving React app: {str(e)}", 500

if __name__ == '__main__':
    print("🎓 Academic Review Simulator v2.0 - EDSL Edition")
    print("📋 Main App: http://localhost:5000")
    print("📡 Backend API: http://localhost:8000")
    print("🔑 Authentication: EDSL Expected Parrot")
    
    app.run(host='0.0.0.0', port=5000, debug=False)