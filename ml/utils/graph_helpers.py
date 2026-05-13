import json
from pathlib import Path

from .constants import MASTER_TOOL_SCHEMA


def normalize_tool_schema(tool):
    """Normalize a tool dictionary to the standard pipeline schema."""
    normalized = {**MASTER_TOOL_SCHEMA, **tool}
    normalized["tool_name"] = normalized.get("tool_name") or normalized.get("name") or ""
    normalized["name"] = normalized.get("name") or normalized.get("tool_name") or ""
    normalized["oauth_scopes"] = normalized.get("oauth_scopes") or []
    normalized["connected_systems"] = normalized.get("connected_systems") or []
    normalized["recommendations"] = normalized.get("recommendations") or []
    normalized["is_quarantined"] = bool(normalized.get("is_quarantined", False))
    normalized["propagation_blocked"] = bool(normalized.get("propagation_blocked", False))
    normalized["time_to_compromise"] = normalized.get("time_to_compromise") or 0
    return normalized


def load_json_file(path):
    path = Path(path)
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def save_json_file(path, value):
    path = Path(path)
    with path.open("w", encoding="utf-8") as handle:
        json.dump(value, handle, indent=2)
