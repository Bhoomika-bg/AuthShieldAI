class RecommendationEngine:
    """
    Generates security recommendations and AI summaries for OAuth tools.

    Recommendations based on:
    - Admin scopes: Revoke admin access
    - High risk: Rotate keys/tokens
    - Inactivity: Revoke permissions
    - Specific systems: Targeted actions (AWS keys, GitHub access)
    - Scope count: Reduce to minimum
    - Threat probability: Enable MFA

    AI summary: Human-readable explanation of tool's risk profile
    """

    def recommend(self, tool):
        try:
            recommendations = []
            scopes = tool.get("oauth_scopes", []) or []
            systems = tool.get("connected_systems", []) or []
            risk_score = tool.get("risk_score", 0)
            risk_label = tool.get("risk_label", "Unknown")
            inactive_days = tool.get("inactive_days", 0)
            threat_probability = tool.get("threat_probability", 0)
            tool_name = tool.get("name", "This tool")

            if "admin" in [scope.lower() for scope in scopes]:
                recommendations.append(f"Immediately revoke admin OAuth scope from {tool_name}")
            if risk_score >= 80:
                recommendations.append(f"Rotate all API keys and OAuth tokens for {tool_name}")
            if inactive_days > 30:
                recommendations.append(f"Revoke all permissions — tool has been inactive for {inactive_days} days")
            if "AWS" in systems:
                recommendations.append("Rotate AWS access keys immediately")
            if "GitHub" in systems and "write" in [scope.lower() for scope in scopes]:
                recommendations.append("Reduce GitHub access to read-only")
            if len(scopes) > 4:
                recommendations.append("Reduce OAuth scopes to minimum required permissions")
            if threat_probability > 70:
                recommendations.append("Enable MFA on this integration immediately")

            top_permissions = ", ".join(scopes[:2]) if scopes else "no scopes"
            if "admin" in [scope.lower() for scope in scopes]:
                concern = "The primary concern is excessive admin-level OAuth access."
            elif len(systems) > 4:
                concern = "It connects to too many systems and increases exposure."
            elif inactive_days > 30:
                concern = "Its prolonged inactivity raises the risk of stale credentials."
            else:
                concern = "The tool should be reviewed for permission and connectivity risk."

            ai_summary = (
                f"{tool_name} has a risk score of {risk_score} ({risk_label}) with {len(scopes)} OAuth scopes including {top_permissions}. "
                f"{concern}"
            )

            tool["recommendations"] = recommendations
            tool["ai_summary"] = ai_summary
            return tool
        except Exception as e:
            raise
