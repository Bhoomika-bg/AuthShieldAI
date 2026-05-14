from fastapi import APIRouter
from pydantic import BaseModel
from services.simulation_service import get_simulation_data, run_simulation

router = APIRouter()

class SimulationRequest(BaseModel):
    compromised_tool: str

@router.get("/")
def get_simulation():
    return get_simulation_data()

@router.post("/simulate")
def start_simulation(request: SimulationRequest):
    return run_simulation(request.compromised_tool)
