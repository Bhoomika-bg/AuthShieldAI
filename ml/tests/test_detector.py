import os
import sys
import unittest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)

from ml.intelligence.anomaly_detector import AnomalyDetector


class AnomalyDetectorTests(unittest.TestCase):
    def test_detect_returns_alerts_for_risky_tool(self):
        tools = [
            {
                "tool_id": "tool-001",
                "name": "Danger App",
                "oauth_scopes": ["admin", "delete", "write", "read", "view"],
                "connected_systems": ["AWS", "GitHub", "Slack", "MongoDB", "Vercel"],
                "inactive_days": 45,
                "risk_score": 90,
            }
        ]

        detector = AnomalyDetector()
        alerts = detector.detect(tools)

        self.assertIsInstance(alerts, list)
        self.assertGreaterEqual(len(alerts), 1)
        self.assertEqual(alerts[0]["tool_id"], "tool-001")
        self.assertIn("severity", alerts[0])


if __name__ == "__main__":
    unittest.main()
