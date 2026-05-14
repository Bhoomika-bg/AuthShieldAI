from fastapi import APIRouter
from services.inventory_service import get_inventory

router = APIRouter()

@router.get("/")
def get_inventory_route():
    return get_inventory()
