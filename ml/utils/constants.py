"""Shared risk thresholds and containment labels.

These constants are used by intelligence modules to simplify risk classification.
"""

RISK_THRESHOLDS = {
    "critical": 80,
    "high": 60,
    "medium": 40,
    "low": 0,
}

SEVERITY_LABELS = {
    "critical": "Critical",
    "high": "High",
    "medium": "Medium",
    "low": "Low",
}

CONTAINMENT_THRESHOLDS = {
    "quarantine_risk": 85,
    "quarantine_probability": 70,
    "inactive_days": 30,
}

MASTER_TOOL_SCHEMA = {
    "tool_id": "",
    "tool_name": "",
    "name": "",
    "oauth_scopes": [],
    "connected_systems": [],
    "inactive_days": 0,
    "risk_score": 0,
    "risk_label": "",
    "trust_score": 0,
    "threat_probability": 0,
    "recommendations": [],
    "ai_summary": "",
    "is_quarantined": False,
    "containment_reason": None,
    "blast_radius": 0,
    "time_to_compromise": 0,
}
