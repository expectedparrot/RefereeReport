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
        """Start EDSL login flow and return login URL"""
        try:
            # We need to capture the login output to extract the URL
            # Create a temporary file to capture output
            old_stdout = sys.stdout
            captured_output = StringIO()
            
            def capture_login():
                sys.stdout = captured_output
                try:
                    # This will generate the login URL and start polling
                    login(timeout=300)  # 5 minute timeout
                except Exception as e:
                    logger.error(f"Login polling error: {e}")
                finally:
                    sys.stdout = old_stdout
            
            # Start login in a separate thread so it doesn't block
            login_thread = threading.Thread(target=capture_login, daemon=True)
            login_thread.start()
            
            # Give it a moment to generate the URL
            time.sleep(2)
            
            # Capture what was printed
            output = captured_output.getvalue()
            sys.stdout = old_stdout
            
            # Extract the URL from the output using regex
            url_match = re.search(r'https://www\.expectedparrot\.com/login\?edsl_auth_token=([^\\]+)', output)
            
            if url_match:
                login_url = url_match.group(0)
                token = url_match.group(1)
                
                # Store session info
                self.login_sessions[session_id] = {
                    'login_url': login_url,
                    'token': token,
                    'thread': login_thread,
                    'status': 'waiting',
                    'api_key': None
                }
                
                logger.info(f"Generated EDSL login URL for session {session_id}")
                
                return {
                    'login_url': login_url,
                    'token': token,
                    'message': 'Please visit the login URL to authenticate with Expected Parrot'
                }
            else:
                raise Exception("Could not extract login URL from EDSL output")
                
        except Exception as e:
            logger.error(f"Failed to start EDSL login flow: {e}")
            raise Exception(f"Failed to start login flow: {e}")
    
    def check_login_status(self, session_id: str) -> Dict[str, any]:
        """Check if login has completed"""
        session = self.login_sessions.get(session_id)
        if not session:
            return {'status': 'not_found', 'message': 'Login session not found'}
        
        try:
            # Check if we can create a Coop instance (meaning login completed)
            test_coop = Coop()
            
            # If we get here, login completed successfully
            api_key = os.environ.get('EXPECTED_PARROT_API_KEY')
            if api_key:
                session['status'] = 'completed'
                session['api_key'] = api_key
                
                return {
                    'status': 'completed', 
                    'message': 'Login completed successfully',
                    'api_key': api_key
                }
            else:
                return {
                    'status': 'waiting',
                    'message': 'Still waiting for authentication'
                }
                
        except Exception as e:
            # Login not completed yet or failed
            if session['thread'].is_alive():
                return {
                    'status': 'waiting',
                    'message': 'Waiting for user to complete login'
                }
            else:
                session['status'] = 'failed'
                return {
                    'status': 'failed',
                    'message': 'Login process failed or timed out'
                }
    
    def cancel_login(self, session_id: str):
        """Cancel login process"""
        session = self.login_sessions.get(session_id)
        if session and session['thread'].is_alive():
            # Note: Can't cleanly kill thread, but mark as cancelled
            session['status'] = 'cancelled'
            logger.info(f"Login cancelled for session {session_id}")
    
    def get_session_info(self, session_id: str) -> Optional[Dict]:
        """Get login session information"""
        return self.login_sessions.get(session_id)

# Global instance
edsl_login_service = EDSLLoginService()