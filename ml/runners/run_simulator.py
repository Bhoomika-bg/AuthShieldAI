import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ml.graph_engine.graph_builder import GraphBuilder
from ml.graph_engine.breach_simulator import BreachSimulator
from ml.graph_engine.centrality_analyzer import CentralityAnalyzer
from ml.graph_engine.propagation_engine import PropagationEngine
from ml.utils.formatter import format_json


def load_simulator_input():
    if not sys.stdin.isatty():
        raw = sys.stdin.read().strip()
        if raw:
            return json.loads(raw)

    mock_tools = Path(__file__).resolve().parents[1] / "mock_inputs" / "tools.json"
    mock_connections = Path(__file__).resolve().parents[1] / "mock_inputs" / "connections.json"
    if mock_tools.exists() and mock_connections.exists():
        return {
            "tools": json.loads(mock_tools.read_text(encoding="utf-8")),
            "connections": json.loads(mock_connections.read_text(encoding="utf-8")),
            "trigger_tool_id": None,
        }

    raise ValueError("No input provided and mock simulator inputs not found.")


def main():
    try:
        data = load_simulator_input()
        tools = data["tools"]
        connections = data["connections"]
        trigger_tool_id = data.get("trigger_tool_id")

        if trigger_tool_id is None and tools:
            trigger_tool_id = max(tools, key=lambda tool: tool.get("risk_score", 0)).get("tool_id")

        builder = GraphBuilder()
        G, adjacency = builder.build(tools, connections)

        analyzer = CentralityAnalyzer()
        centrality_scores = analyzer.analyze(G)

        for tool in tools:
            tool["centrality_score"] = centrality_scores[tool["tool_id"]]

        G, adjacency = builder.build(tools, connections)

        simulator = BreachSimulator()
        simulation = simulator.simulate(G, trigger_tool_id)

        if "error" in simulation:
            final_result = simulation
        else:
            engine = PropagationEngine()
            propagation_metrics = engine.calculate(G, simulation["propagation_path"], simulation["blast_radius"])
            final_result = {**simulation, **propagation_metrics}

        sys.stdout.write(format_json(final_result))
    except Exception as e:
        sys.stdout.write(format_json({"error": str(e)}))


if __name__ == "__main__":
    main()