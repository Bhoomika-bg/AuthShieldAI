import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ml.graph_engine.breach_simulator import BreachSimulator
from ml.graph_engine.centrality_analyzer import CentralityAnalyzer
from ml.graph_engine.graph_builder import GraphBuilder
from ml.graph_engine.propagation_engine import PropagationEngine
from ml.intelligence import (
    AnomalyDetector,
    ContainmentEngine,
    RecommendationEngine,
    RiskScorer,
    TrustAnalyzer,
)
from ml.utils.formatter import format_json
from ml.utils.graph_helpers import load_json_file, normalize_tool_schema
import os


def load_mock_inputs():
    root = Path(__file__).resolve().parents[1]
    tools_path = root / "mock_inputs" / "tools.json"
    connections_path = root / "mock_inputs" / "connections.json"
    tools = load_json_file(tools_path)
    connections = load_json_file(connections_path)
    return tools, connections


def aggregate_recommendations(tools):
    unique = []
    for tool in tools:
        for item in tool.get("recommendations", []):
            if item not in unique:
                unique.append(item)
    return unique


def build_summary(primary_tool, tools, simulation):
    if not primary_tool:
        return {
            "risk_score": 0,
            "risk_label": "Unknown",
            "trust_score": 0,
            "threat_probability": 0,
            "recommendations": [],
            "ai_summary": "No tool data available.",
            "is_quarantined": False,
            "containment_reason": None,
            "blast_radius": simulation.get("blast_radius", 0) if isinstance(simulation, dict) else 0,
            "infection_path": [],
            "propagation_blocked": False,
            "time_to_compromise": simulation.get("time_to_full_compromise", 0) if isinstance(simulation, dict) else 0,
        }

    return {
        "risk_score": primary_tool.get("risk_score", 0),
        "risk_label": primary_tool.get("risk_label", "Unknown"),
        "trust_score": primary_tool.get("trust_score", 0),
        "threat_probability": primary_tool.get("threat_probability", 0),
        "recommendations": aggregate_recommendations(tools),
        "ai_summary": primary_tool.get("ai_summary", ""),
        "is_quarantined": primary_tool.get("is_quarantined", False),
        "containment_reason": primary_tool.get("containment_reason"),
        "blast_radius": simulation.get("blast_radius", 0) if isinstance(simulation, dict) else 0,
        "infection_path": [node.get("tool_id") for node in simulation.get("propagation_path", [])] if isinstance(simulation, dict) else [],
        "propagation_blocked": any(tool.get("propagation_blocked", False) for tool in tools),
        "time_to_compromise": simulation.get("time_to_full_compromise", 0) if isinstance(simulation, dict) else 0,
    }


def run_pipeline():
    tools, connections = load_mock_inputs()
    normalized_tools = [normalize_tool_schema(tool) for tool in tools]

    scorer = RiskScorer()
    detector = AnomalyDetector()
    trust_analyzer = TrustAnalyzer()
    recommendation_engine = RecommendationEngine()
    containment_engine = ContainmentEngine()

    scored_tools = scorer.score_all(normalized_tools)
    alerts = detector.detect(scored_tools)

    for tool in scored_tools:
        trust_analyzer.analyze(tool)
        recommendation_engine.recommend(tool)

    evaluated_tools = containment_engine.evaluate(scored_tools)

    graph_builder = GraphBuilder()
    graph, adjacency = graph_builder.build(evaluated_tools, connections)

    centrality_engine = CentralityAnalyzer()
    centrality_scores = centrality_engine.analyze(graph)
    for tool in evaluated_tools:
        tool["centrality_score"] = centrality_scores.get(tool["tool_id"], 0)

    primary_tool = max(evaluated_tools, key=lambda tool: tool.get("risk_score", 0), default=None)
    trigger_tool_id = primary_tool.get("tool_id") if primary_tool else None

    breach_simulator = BreachSimulator()
    simulation = breach_simulator.simulate(graph, trigger_tool_id)

    if "error" not in simulation:
        propagation_engine = PropagationEngine()
        propagation_metrics = propagation_engine.calculate(graph, simulation["propagation_path"], simulation["blast_radius"])
        simulation.update(propagation_metrics)

    # Map node and edge data for frontend
    nodes_data = [{"id": node, **data} for node, data in graph.nodes(data=True)]
    edges_data = [{"source": u, "target": v, **data} for u, v, data in graph.edges(data=True)]

    final_response = {
        "dashboard": build_summary(primary_tool, evaluated_tools, simulation),
        "graph": {
            "nodes": nodes_data,
            "edges": edges_data,
            "trigger_tool_id": trigger_tool_id,
        },
        "simulation": simulation,
        "alerts": alerts,
        "inventory": evaluated_tools,
        "containment": {
            "active_quarantines": [t for t in evaluated_tools if t.get("is_quarantined")],
            "containment_actions": simulation.get("containment_actions", [])
        }
    }

    # Ensure output directory exists
    outputs_dir = ROOT / "outputs"
    os.makedirs(outputs_dir, exist_ok=True)
    
    # Export individual JSON files
    for key, data in final_response.items():
        with open(outputs_dir / f"{key}.json", "w") as f:
            json.dump(data, f, indent=2)

    return final_response


def main():
    try:
        result = run_pipeline()
        print(format_json({"status": "Success", "message": "Pipeline executed and exported to outputs/"}))
    except Exception as exc:
        print(format_json({"error": str(exc)}))


if __name__ == "__main__":
    main()
