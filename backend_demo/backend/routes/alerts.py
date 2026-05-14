from fastapi import APIRouter
from services.alert_service import get_alerts

router = APIRouter()

@router.get("/")
def get_alerts_route():
    return get_alerts()
