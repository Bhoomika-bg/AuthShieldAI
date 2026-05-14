import uuid
from datetime import datetime

def generate_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"

def get_current_timestamp() -> str:
    return datetime.utcnow().isoformat() + "Z"
