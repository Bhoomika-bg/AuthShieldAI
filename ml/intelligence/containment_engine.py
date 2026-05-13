import datetime

from ..utils.constants import CONTAINMENT_THRESHOLDS


class ContainmentEngine:
    """
    Evaluates tools for automatic containment/quarantine.

    Containment triggers when:
    - Risk score > 85
    - Threat probability > 80
    - Inactive days > 30

    When quarantined:
    - Sets is_quarantined = True
    - Records containment details (status, severity, action)
    - Adds AI explanation and frontend visualization fields
    - Blocks propagation and isolates from trust graph
    """

    def evaluate(self, tools):
        try:
            for tool in tools:
                risk_score = tool.get("risk_score", 0)
                threat_probability = tool.get("threat_probability", 0)
                inactive_days = tool.get("inactive_days", 0)
                should_quarantine = (
                    risk_score > CONTAINMENT_THRESHOLDS["quarantine_risk"] and
                    threat_probability > CONTAINMENT_THRESHOLDS["quarantine_probability"] and
                    inactive_days > CONTAINMENT_THRESHOLDS["inactive_days"]
                )

                if should_quarantine:
                    tool["is_quarantined"] = True
                    tool["containment_reason"] = (
                        f"Auto-quarantined: risk_score={risk_score}, threat_probability={threat_probability}, inactive_days={inactive_days}"
                    )
                    tool["containment_time"] = datetime.datetime.now().isoformat()
                    tool["containment_status"] = "ACTIVE"
                    tool["containment_severity"] = "CRITICAL"
                    tool["containment_action"] = "OAuth trust temporarily isolated"
                    tool["ai_explanation"] = "This integration was quarantined because it combines high-risk OAuth scopes, excessive connectivity, and prolonged inactivity."
                    tool["graph_status"] = "ISOLATED"
                    tool["edge_state"] = "DISCONNECTED"
                    tool["propagation_blocked"] = True
                else:
                    tool["is_quarantined"] = False
                    tool["containment_reason"] = None
                    tool["containment_time"] = None
                    tool["containment_status"] = "INACTIVE"
                    tool["containment_severity"] = None
                    tool["containment_action"] = None
                    tool["ai_explanation"] = None
                    tool["graph_status"] = "CONNECTED"
                    tool["edge_state"] = "ACTIVE"
                    tool["propagation_blocked"] = False
            return tools
        except Exception as e:
            raise
