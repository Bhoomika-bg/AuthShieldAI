import os
import sys
import unittest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)

from ml.intelligence.risk_scorer import RiskScorer


class RiskScorerTests(unittest.TestCase):
    def test_score_assigns_risk_label(self):
        tool = {
            "tool_id": "tool-001",
            "name": "Admin Tool",
            "oauth_scopes": ["admin", "read"],
            "connected_systems": ["AWS", "GitHub"],
            "inactive_days": 50,
        }

        scorer = RiskScorer()
        result = scorer.score(tool)

        self.assertIn("risk_score", result)
        self.assertIn("risk_label", result)
        self.assertGreaterEqual(result["risk_score"], 40)
        self.assertEqual(result["risk_label"], "Medium")


if __name__ == "__main__":
    unittest.main()
