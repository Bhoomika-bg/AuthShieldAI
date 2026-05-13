import os
import sys
import unittest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)

from ml.intelligence.containment_engine import ContainmentEngine


class ContainmentEngineTests(unittest.TestCase):
    def test_evaluate_quarantines_high_risk_tool(self):
        tools = [
            {
                "tool_id": "tool-001",
                "name": "Risky Connector",
                "risk_score": 90,
                "threat_probability": 85,
                "inactive_days": 45,
            }
        ]

        engine = ContainmentEngine()
        result = engine.evaluate(tools)

        self.assertTrue(result[0]["is_quarantined"])
        self.assertIsNotNone(result[0]["containment_reason"])
        self.assertIsNotNone(result[0]["containment_time"])


if __name__ == "__main__":
    unittest.main()
