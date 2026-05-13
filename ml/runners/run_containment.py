import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ml.intelligence.containment_engine import ContainmentEngine
from ml.utils.formatter import format_json


def load_tools_input():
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

        containment_engine = ContainmentEngine()
        results = containment_engine.evaluate(data)
        print(format_json(results))
    except Exception as e:
        print(format_json({"error": str(e)}))


if __name__ == "__main__":
    main()
