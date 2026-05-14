from ..utils.constants import RISK_THRESHOLDS, SEVERITY_LABELS
from ..utils.scoring_config import DORMANCY_WEIGHTS, PERMISSION_WEIGHTS, SYSTEM_WEIGHTS


class RiskScorer:
    """
    Calculates risk scores for OAuth tools based on permissions, connected systems, and inactivity.

    Scoring logic:
    - Permission score: Sum of weights for OAuth scopes (admin=30, write=20, etc.)
    - System score: Sum of weights for connected systems (AWS=20, GitHub=20, etc.)
    - Dormancy score: Based on inactive days (60+ days = 100 risk)
    - Final score: Weighted average (40% permission, 30% system, 30% dormancy)
    - Risk label: Based on thresholds (0-39 Low, 40-59 Medium, 60-79 High, 80-100 Critical)
    """

    def score(self, tool):
        try:
            scopes = tool.get("oauth_scopes", []) or []
            systems = tool.get("connected_systems", []) or []
            permission_score = self._calculate_permission_score(scopes)
            system_score = self._calculate_system_score(systems)
            dormancy_score = self._calculate_dormancy_score(tool.get("inactive_days", 0))
            connectivity_score = min(len(systems) * 15, 100)

            final_score = round(permission_score * 0.40 + system_score * 0.30 + dormancy_score * 0.30)
            final_score = max(0, min(100, final_score))
            risk_label = self._get_risk_label(final_score)

            tool["permission_risk"] = permission_score
            tool["system_risk"] = system_score
            tool["dormancy_risk"] = dormancy_score
            tool["connectivity_risk"] = connectivity_score
            tool["risk_score"] = final_score
            tool["risk_label"] = risk_label
            tool["severity"] = risk_label.upper()
            tool["blast_radius_estimate"] = min(100, int((final_score / 100) * 15)) # Placeholder mock estimate
            tool["propagation_risk"] = risk_label
            return tool
        except Exception as e:
            raise

    def score_all(self, tools):
        try:
            return [self.score(tool) for tool in tools]
        except Exception as e:
            raise

    def _calculate_permission_score(self, scopes):
        """Calculate risk from OAuth scopes. Higher scopes = higher risk."""
        score = 0
        for scope in scopes:
            normalized = scope.lower()
            score += PERMISSION_WEIGHTS.get(normalized, 0)
        return min(score, 100)

    def _calculate_system_score(self, systems):
        """Calculate risk from connected systems. Critical systems = higher risk."""
        score = 0
        for system in systems:
            normalized = system.lower()
            score += SYSTEM_WEIGHTS.get(normalized, SYSTEM_WEIGHTS["default"])
        return min(score, 100)

    def _calculate_dormancy_score(self, inactive_days):
        """Calculate risk from inactivity. Longer inactivity = higher risk."""
        for days_threshold, weight in DORMANCY_WEIGHTS:
            if inactive_days >= days_threshold:
                return weight
        return 0

    def _get_risk_label(self, score):
        """Assign risk label based on score thresholds."""
        if score >= RISK_THRESHOLDS["critical"]:
            return SEVERITY_LABELS["critical"]
        if score >= RISK_THRESHOLDS["high"]:
            return SEVERITY_LABELS["high"]
        if score >= RISK_THRESHOLDS["medium"]:
            return SEVERITY_LABELS["medium"]
        return SEVERITY_LABELS["low"]
