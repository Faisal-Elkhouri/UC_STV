import uuid
import shutil
import time


class SessionStore:
    TTL_SECONDS = 3600  # 1 hour

    def __init__(self):
        self._sessions = {}

    def create(self, election, upload_dir=None):
        self._cleanup_expired()
        session_id = str(uuid.uuid4())
        self._sessions[session_id] = {
            "election": election,
            "upload_dir": upload_dir,
            "created_at": time.time(),
        }
        return session_id

    def get(self, session_id):
        session = self._sessions.get(session_id)
        if session is None:
            return None
        if time.time() - session["created_at"] > self.TTL_SECONDS:
            self.delete(session_id)
            return None
        return session

    def delete(self, session_id):
        session = self._sessions.pop(session_id, None)
        if session and session.get("upload_dir"):
            shutil.rmtree(session["upload_dir"], ignore_errors=True)

    def _cleanup_expired(self):
        now = time.time()
        expired = [
            sid for sid, s in self._sessions.items()
            if now - s["created_at"] > self.TTL_SECONDS
        ]
        for sid in expired:
            self.delete(sid)
