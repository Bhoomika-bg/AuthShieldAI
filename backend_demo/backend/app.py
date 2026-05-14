import uvicorn
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from routes.dashboard import router as dashboard_router
from routes.graph import router as graph_router
from routes.simulation import router as simulation_router
from routes.alerts import router as alerts_router
from routes.inventory import router as inventory_router
from routes.settings import router as settings_router

app = FastAPI(title="AuthShield AI Backend", description="Lightweight mock backend for AuthShield AI", version="1.0.0")

# Mount frontend UI if present
frontend_dir = Path(__file__).resolve().parents[2] / 'Frontend' / 'Frontend'
if frontend_dir.exists():
    app.mount('/ui', StaticFiles(directory=str(frontend_dir), html=True), name='frontend')

# Enable CORS for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard_router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(graph_router, prefix="/api/graph", tags=["Graph"])
app.include_router(simulation_router, prefix="/api/simulation", tags=["Simulation"])
app.include_router(alerts_router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(inventory_router, prefix="/api/inventory", tags=["Inventory"])
app.include_router(settings_router, prefix="/api/settings", tags=["Settings"])

@app.get("/")
def root():
    return {
        "message": "Welcome to AuthShield AI API. Visit /docs for API documentation.",
        "frontend": "/ui/index.html"
    }

@app.on_event("startup")
async def startup_event():
    print("AuthShield AI backend started. Serving APIs and UI if available.")

if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
