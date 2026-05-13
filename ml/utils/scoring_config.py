"""Scoring weights used for risk and exposure calculations.

This module keeps the scoring configuration separate from business logic.
"""

PERMISSION_WEIGHTS = {
    "admin": 30,
    "full_access": 30,
    "write": 20,
    "delete": 20,
    "read": 8,
    "send": 8,
    "view": 3,
    "basic": 3,
}

SYSTEM_WEIGHTS = {
    "aws": 20,
    "github": 20,
    "mongodb": 20,
    "google workspace": 15,
    "slack": 15,
    "vercel": 10,
    "linear": 10,
    "default": 5,
}

DORMANCY_WEIGHTS = [
    (60, 100),
    (30, 70),
    (7, 40),
    (0, 10),
]
