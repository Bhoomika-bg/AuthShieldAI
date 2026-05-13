import os
import sys
import unittest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)

from ml.graph_engine.graph_builder import GraphBuilder
from ml.graph_engine.breach_simulator import BreachSimulator
from ml.graph_engine.propagation_engine import PropagationEngine


class SimulatorTests(unittest.TestCase):
    def test_simulation_skips_quarantined_nodes(self):
        tools = [
            {"tool_id": "tool-001", "name": "Source", "risk_score": 90, "threat_probability": 90, "is_quarantined": False},
            {"tool_id": "tool-002", "name": "Blocked", "risk_score": 80, "threat_probability": 80, "is_quarantined": True},
            {"tool_id": "tool-003", "name": "Target", "risk_score": 40, "threat_probability": 30, "is_quarantined": False},
        ]
        connections = [
            {"source": "tool-001", "target": "tool-002", "propagation_weight": 0.9},
            {"source": "tool-002", "target": "tool-003", "propagation_weight": 0.7},
        ]

        builder = GraphBuilder()
        graph, _ = builder.build(tools, connections)

        simulator = BreachSimulator()
        result = simulator.simulate(graph, "tool-001")

        self.assertEqual(result["trigger_tool_id"], "tool-001")
        self.assertEqual(result["blast_radius"], 1)
        self.assertEqual(result["total_tools_infected"], 1)
        self.assertEqual(result["propagation_path"][0]["tool_id"], "tool-001")

        engine = PropagationEngine()
        metrics = engine.calculate(graph, result["propagation_path"], result["blast_radius"])

        self.assertIn("infection_probability", metrics)
        self.assertIn("propagation_speed", metrics)


if __name__ == "__main__":
    unittest.main()
