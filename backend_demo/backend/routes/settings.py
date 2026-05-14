from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def get_settings():
    return {
        "connected_integrations": ["GitHub", "Slack", "AWS", "Google Workspace", "ChatGPT Plugin"],
        "containment_settings": {
            "auto_quarantine": True,
            "notify_admins": True,
            "block_lateral_movement": True
        },
        "organization_trust_status": "Elevated Risk"
    }
