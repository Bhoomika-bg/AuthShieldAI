from fastapi import APIRouter
from services.risk_service import get_dashboard_data

router = APIRouter()

@router.get("/")
def get_dashboard():
    return get_dashboard_data()
