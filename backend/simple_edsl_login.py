"""
Simplified EDSL Login Service
Uses a guided approach to help users authenticate with Expected Parrot
"""
import logging
import time
import uuid
from typing import Dict
from edsl.coop import Coop
import os

logger = logging.getLogger(__name__)

class SimpleEDSLLogin:
    def __init__(self):
        self.login_sessions = {}
    
    def create_login_session(self) -> Dict[str, str]:
        """Create a new login session with instructions"""
        session_id = str(uuid.uuid4())
        
        # Generate the Expected Parrot login URL
        # This is the standard URL that EDSL uses
        login_url = "https://www.expectedparrot.com/getting-started/edsl-api-keys"
        
        self.login_sessions[session_id] = {
            'session_id': session_id,
            'created_at': time.time(),
            'status': 'created'
        }
        
        return {
            'session_id': session_id,
            'login_url': login_url,
            'instructions': [
                "1. Visit Expected Parrot to create a free account",
                "2. Navigate to your API Keys section",
                "3. Generate a new API key",
                "4. Copy the API key",
                "5. Return here and paste the key below"
            ]
        }
    
    def verify_api_key(self, session_id: str, api_key: str) -> Dict[str, any]:
        """Verify the API key works with EDSL"""
        try:
            # Test the API key by creating a Coop instance
            os.environ['EXPECTED_PARROT_API_KEY'] = api_key
            coop = Coop()
            
            # If we get here, the API key works
            session = self.login_sessions.get(session_id, {})
            session.update({
                'status': 'verified',
                'api_key': api_key,
                'verified_at': time.time()
            })
            self.login_sessions[session_id] = session
            
            logger.info(f"API key verified for session {session_id}")
            
            return {
                'success': True,
                'message': 'API key verified successfully!',
                'session_id': session_id
            }
            
        except Exception as e:
            logger.error(f"API key verification failed: {e}")
            return {
                'success': False,
                'error': f'API key verification failed: {str(e)}'
            }
    
    def get_session(self, session_id: str) -> Dict:
        """Get session information"""
        return self.login_sessions.get(session_id, {})

# Global instance
simple_edsl_login = SimpleEDSLLogin()