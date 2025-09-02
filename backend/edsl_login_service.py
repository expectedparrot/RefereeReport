"""
EDSL Login Service - Handles Expected Parrot authentication flow
"""
import logging
import asyncio
from typing import Dict, Optional
import threading
import time
from edsl.coop import Coop
from edsl import login
import tempfile
import os
import sys
from io import StringIO
import re

logger = logging.getLogger(__name__)

class EDSLLoginService:
    def __init__(self):
        self.login_sessions = {}
        
    def start_login_flow(self, session_id: str) -> Dict[str, str]:
        """Start EDSL login flow using internal EDSL API"""
        try:
            from edsl.coop.coop import Coop
            import uuid
            
            # Create a unique token for this session
            auth_token = str(uuid.uuid4()).replace('-', '')[:24]
            
            # Create the Expected Parrot login URL manually
            # This follows the same pattern that EDSL uses internally
            login_url = f"https://www.expectedparrot.com/login?edsl_auth_token={auth_token}"
            
            # Store session info
            self.login_sessions[session_id] = {
                'login_url': login_url,
                'token': auth_token,
                'status': 'waiting',
                'api_key': None,
                'created_at': time.time()
            }
            
            logger.info(f"Generated EDSL login URL for session {session_id}: {login_url}")
            
            return {
                'login_url': login_url,
                'token': auth_token,
                'message': 'Please visit the login URL to authenticate with Expected Parrot'
            }
                
        except Exception as e:
            logger.error(f"Failed to start EDSL login flow: {e}")
            raise Exception(f"Failed to start login flow: {e}")
    
    def check_login_status(self, session_id: str) -> Dict[str, any]:
        """Check if login has completed by polling Expected Parrot API"""
        session = self.login_sessions.get(session_id)
        if not session:
            return {'status': 'not_found', 'message': 'Login session not found'}
        
        try:
            import requests
            
            # Check with Expected Parrot API if the token has been used
            auth_token = session['token']
            
            # Poll Expected Parrot API to check if authentication completed
            api_url = f"https://api.expectedparrot.com/api/v0/check-auth-token"
            response = requests.post(
                api_url,
                json={'auth_token': auth_token},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get('authenticated') and data.get('api_key'):
                    api_key = data['api_key']
                    session['status'] = 'completed'
                    session['api_key'] = api_key
                    
                    # Set environment variable for EDSL
                    os.environ['EXPECTED_PARROT_API_KEY'] = api_key
                    
                    return {
                        'status': 'completed',
                        'message': 'Login completed successfully',
                        'api_key': api_key
                    }
                else:
                    return {
                        'status': 'waiting',
                        'message': 'Waiting for user to complete login'
                    }
            
            # Check if session has timed out (10 minutes)
            if time.time() - session['created_at'] > 600:
                session['status'] = 'timeout'
                return {
                    'status': 'timeout',
                    'message': 'Login session timed out. Please try again.'
                }
            
            return {
                'status': 'waiting',
                'message': 'Waiting for user to complete login'
            }
                
        except Exception as e:
            logger.error(f"Error checking login status: {e}")
            return {
                'status': 'waiting',
                'message': 'Still checking authentication status'
            }
    
    def cancel_login(self, session_id: str):
        """Cancel login process"""
        session = self.login_sessions.get(session_id)
        if session:
            session['status'] = 'cancelled'
            logger.info(f"Login cancelled for session {session_id}")
    
    def get_session_info(self, session_id: str) -> Optional[Dict]:
        """Get login session information"""
        return self.login_sessions.get(session_id)

# Global instance
edsl_login_service = EDSLLoginService()