import json
from pathlib import Path


def _get_ml_output_file_path(file_name: str) -> Path:
    current_dir = Path(__file__).resolve().parent
    backend_root = current_dir.parent
    workspace_root = backend_root.parent
    ml_outputs_dir = workspace_root / 'AuthShieldAi' / 'AuthShieldAi' / 'outputs'
    ml_file = ml_outputs_dir / file_name
    if ml_file.exists():
        return ml_file
    return current_dir.parent / 'mock' / file_name


def load_json_data(file_name: str):
    """Load JSON data from the ML outputs directory, falling back to mock data."""
    file_path = _get_ml_output_file_path(file_name)
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_json_data(file_name: str, data: dict):
    """Save JSON data to the backend outputs directory."""
    current_dir = Path(__file__).resolve().parent
    outputs_dir = current_dir.parent / 'outputs'
    outputs_dir.mkdir(parents=True, exist_ok=True)
    with open(outputs_dir / file_name, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
