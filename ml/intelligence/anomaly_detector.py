import datetime

class AnomalyDetector:
    def detect(self, tools):
        try:
            alerts = []
            for index, tool in enumerate(tools, start=1):
                anomaly_score = 0
                scopes = tool.get("oauth_scopes", []) or []
                systems = tool.get("connected_systems", []) or []
                category = (tool.get("category") or "").lower()
                inactive_days = tool.get("inactive_days", 0)

                if inactive_days > 30 and "admin" in [s.lower() for s in scopes]:
                    anomaly_score += 40
                    alerts.append(self._build_alert(index, tool, "DormantAdmin", anomaly_score, "A dormant tool retains admin privileges after 30 days of inactivity."))

                if len(scopes) > 4:
                    extra = len(scopes) - 4
                    anomaly_score += 20 * extra
                    alerts.append(self._build_alert(index, tool, "OverPermission", anomaly_score, "The tool has more than 4 OAuth scopes, increasing permission risk."))

                if len(systems) > 4:
                    anomaly_score += 25
                    alerts.append(self._build_alert(index, tool, "ExcessiveAccess", anomaly_score, "This tool is connected to too many external systems and increases exposure."))

                if category in {"productivity", "communication"} and "admin" in [s.lower() for s in scopes]:
                    anomaly_score += 35
                    alerts.append(self._build_alert(index, tool, "ScopeMismatch", anomaly_score, "A productivity or communication tool should not require admin-level access."))

                tool["anomaly_score"] = min(100, max(0, anomaly_score))
            return alerts
        except Exception as e:
            raise

    def _build_alert(self, index, tool, alert_type, anomaly_score, description):
        severity = self._severity_from_score(anomaly_score)
        threat_probability = min(100, round((tool.get("risk_score", 0) * 0.5) + (anomaly_score * 0.5)))
        alert_id = f"alert_{index:03d}"
        return {
            "alert_id": alert_id,
            "tool_id": tool.get("tool_id"),
            "tool_name": tool.get("name"),
            "severity": severity,
            "alert_type": alert_type,
            "title": f"{alert_type} detected for {tool.get('name')}",
            "description": description,
            "risk_score": tool.get("risk_score"),
            "threat_probability": threat_probability,
            "recommended_action": self._recommended_action(alert_type),
            "created_at": datetime.date.today().isoformat(),
            "is_resolved": False,
        }

    def _severity_from_score(self, score):
        if score >= 80:
            return "Critical"
        if score >= 60:
            return "High"
        return "Medium"

    def _recommended_action(self, alert_type):
        if alert_type == "DormantAdmin":
            return "Remove admin access and review inactive tool permissions."
        if alert_type == "OverPermission":
            return "Reduce OAuth scope grants to only required permissions."
        if alert_type == "ExcessiveAccess":
            return "Restrict connected systems and eliminate unnecessary integrations."
        if alert_type == "ScopeMismatch":
            return "Review scope requirements and remove admin permissions for this tool."
        return "Investigate and remediate the alert."