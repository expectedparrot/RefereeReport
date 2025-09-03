"""
EDSL Web Authentication Service
Mirrors EDSL's native login() function behavior for web applications
"""
import logging
import time
import secrets
import requests
import uuid
from typing import Dict, Optional, Any
from edsl.coop.coop import Coop
import os

logger = logging.getLogger(__name__)

class EDSLWebAuth:
    """
    Web-based EDSL authentication that mirrors the native login() flow
    """
    
    def __init__(self):
        self.auth_sessions = {}
        
    def create_auth_session(self) -> Dict[str, str]:
        """
        Create a new EDSL authentication session
        Mirrors EDSL's login() function URL generation
        """
        try:
            # Generate session ID for our web tracking
            session_id = str(uuid.uuid4())
            
            # Generate auth token exactly like EDSL does
            edsl_auth_token = secrets.token_urlsafe(16)
            
            # Create login URL using EDSL's pattern - use hardcoded URL like EDSL does
            expected_parrot_url = "https://www.expectedparrot.com"
            login_url = f"{expected_parrot_url}/login?edsl_auth_token={edsl_auth_token}"
            
            # Store session info
            self.auth_sessions[session_id] = {
                'edsl_auth_token': edsl_auth_token,
                'login_url': login_url,
                'created_at': time.time(),
                'status': 'waiting',
                'api_key': None
            }
            
            logger.info(f"Created EDSL auth session {session_id} with token {edsl_auth_token}")
            
            return {
                'session_id': session_id,
                'login_url': login_url,
                'edsl_auth_token': edsl_auth_token,
                'message': 'Please visit the login URL to authenticate with Expected Parrot'
            }
            
        except Exception as e:
            logger.error(f"Failed to create EDSL auth session: {e}")
            raise Exception(f"Failed to create auth session: {e}")
    
    def check_auth_status(self, session_id: str) -> Dict[str, Any]:
        """
        Check authentication status by polling Expected Parrot
        Uses EDSL's internal _get_api_key mechanism
        """
        session = self.auth_sessions.get(session_id)
        if not session:
            return {'status': 'not_found', 'message': 'Auth session not found'}
        
        # If already completed, return the completion status
        if session.get('status') == 'completed':
            return {
                'status': 'completed',
                'message': 'Successfully authenticated with Expected Parrot',
                'api_key': session.get('api_key')
            }
        
        # If already timed out or cancelled, return that status
        if session.get('status') in ['timeout', 'cancelled', 'error']:
            return {
                'status': session['status'],
                'message': session.get('message', f"Authentication {session['status']}")
            }
        
        try:
            # Use EDSL's Coop class to check for API key
            # This mirrors the internal _get_api_key method
            coop = Coop()
            edsl_auth_token = session['edsl_auth_token']
            
            # Call EDSL's internal API key retrieval method
            api_key = coop._get_api_key(edsl_auth_token)
            
            if api_key is not None and api_key != '':
                # Store the API key using EDSL's handler
                coop.ep_key_handler.store_ep_api_key(api_key)
                
                # Set environment variable for immediate use
                os.environ['EXPECTED_PARROT_API_KEY'] = api_key
                
                # Update session with persistent completion status
                session['status'] = 'completed'
                session['api_key'] = api_key
                session['completed_at'] = time.time()
                
                logger.info(f"Authentication completed for session {session_id}")
                
                return {
                    'status': 'completed',
                    'message': 'Successfully authenticated with Expected Parrot',
                    'api_key': api_key,
                    'needs_app_session': True  # Signal that app session should be created
                }
            else:
                # Check for timeout (10 minutes like EDSL default)
                if time.time() - session['created_at'] > 600:
                    session['status'] = 'timeout'
                    session['message'] = 'Authentication session timed out. Please try again.'
                    return {
                        'status': 'timeout',
                        'message': 'Authentication session timed out. Please try again.'
                    }
                
                return {
                    'status': 'waiting', 
                    'message': 'Waiting for user to complete authentication'
                }
                
        except Exception as e:
            logger.error(f"Error checking auth status for session {session_id}: {e}")
            session['status'] = 'error'
            session['message'] = f'Error checking authentication status: {str(e)}'
            return {
                'status': 'error',
                'message': f'Error checking authentication status: {str(e)}'
            }
    
    def get_session(self, session_id: str) -> Optional[Dict]:
        """Get session information"""
        return self.auth_sessions.get(session_id)
    
    def cancel_auth(self, session_id: str):
        """Cancel authentication session"""
        session = self.auth_sessions.get(session_id)
        if session:
            session['status'] = 'cancelled'
            logger.info(f"Authentication cancelled for session {session_id}")

# Global instance
edsl_web_auth = EDSLWebAuth()