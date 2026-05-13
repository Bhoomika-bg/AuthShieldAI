# AuthShield AI

AuthShield AI is now a unified AI-powered OAuth trust intelligence and automated containment platform.

## Project structure

- `ml/intelligence/` - risk scoring, anomaly detection, trust analysis, recommendations, containment
- `ml/graph_engine/` - graph builder, breach simulator, propagation analysis, centrality metrics
- `ml/runners/` - modular runners plus `run_full_pipeline.py` for end-to-end execution
- `ml/mock_inputs/` - tool and connection mock data for pipeline simulation
- `ml/utils/` - shared pipeline constants and helper utilities
- `ml/tests/` - unit tests covering scoring, detection, containment, and simulation
- `backend/` / `frontend/` - placeholders for future integration

## Run the full pipeline

From the workspace root:

```powershell
python ml/runners/run_full_pipeline.py
```

The runner prints frontend-ready pretty JSON with unified results.
