import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ml.intelligence.risk_scorer import RiskScorer
from ml.intelligence.trust_analyzer import TrustAnalyzer
from ml.intelligence.recommendation_engine import RecommendationEngine
from ml.intelligence.containment_engine import ContainmentEngine
from ml.intelligence.anomaly_detector import AnomalyDetector
from ml.utils.formatter import format_json


def load_tools_input():
    """Load JSON from stdin when piped, otherwise fall back to mock tools sample."""
    if not sys.stdin.isatty():
        raw = sys.stdin.read().strip()
        if raw:
            return json.loads(raw)

    mock_path = Path(__file__).resolve().parents[1] / "mock_inputs" / "tools.json"
    if mock_path.exists():
        return json.loads(mock_path.read_text(encoding="utf-8"))

    raise ValueError("No input provided and mock tools.json not found.")


def main():
    try:
        data = load_tools_input()
        if not isinstance(data, list):
            raise ValueError("Expected a JSON array of tools")

        scorer = RiskScorer()
        trust_analyzer = TrustAnalyzer()
        recommendation_engine = RecommendationEngine()
        containment_engine = ContainmentEngine()

        scored_tools = scorer.score_all(data)

        # Detect anomalies first to set anomaly_score for trust analysis
        detector = AnomalyDetector()
        detector.detect(scored_tools)

        for tool in scored_tools:
            trust_analyzer.analyze(tool)
            recommendation_engine.recommend(tool)

        results = containment_engine.evaluate(scored_tools)
        print(format_json(results))
    except Exception as e:
        print(format_json({"error": str(e)}))


if __name__ == "__main__":
    main()
