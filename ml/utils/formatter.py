"""Helper functions for JSON formatting and timestamp building.

These helpers make runner output easier to consume from a Node.js backend.
"""

import json
from datetime import datetime


def format_json(value, indent=2):
    """Return a JSON string formatted for readability."""
    return json.dumps(value, indent=indent)


def parse_json(text):
    """Parse JSON text into a Python object."""
    return json.loads(text)


def current_timestamp():
    """Return the current timestamp in ISO format."""
    return datetime.now().isoformat(sep=" ", timespec="seconds")


def build_response(data):
    """Build a successful JSON response payload."""
    return {"status": "ok", "data": data, "timestamp": current_timestamp()}


def build_error_response(message):
    """Build a standard JSON error payload."""
    return {"status": "error", "message": message, "timestamp": current_timestamp()}
