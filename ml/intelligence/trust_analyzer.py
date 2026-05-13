class TrustAnalyzer:
    """
    Analyzes trust and threat levels for OAuth tools.

    Trust score: Inverse of risk score (100 - risk_score)
    Threat probability: Weighted average of risk and anomaly scores
    Exposure index: Based on number of connected systems (10 points per system)
    Critical node: Tools with risk_score >= 80
    """

    def analyze(self, tool):
        try:
            risk_score = tool.get("risk_score", 0)
            anomaly_score = tool.get("anomaly_score", 0)
            exposure_index = min(100, len(tool.get("connected_systems", []) or []) * 10)
            trust_score = max(0, min(100, 100 - risk_score))
            threat_probability = min(100, round(risk_score * 0.6 + anomaly_score * 0.4))
            is_critical_node = risk_score >= 80

            tool["trust_score"] = trust_score
            tool["threat_probability"] = threat_probability
            tool["exposure_index"] = exposure_index
            tool["is_critical_node"] = is_critical_node
            return tool
        except Exception as e:
            raise
