class PropagationEngine:
    def calculate(self, G, propagation_path, blast_radius):
        if not propagation_path:
            time_to_full_compromise = 0
        else:
            time_to_full_compromise = max(node["time_to_compromise"] for node in propagation_path)
        
        propagation_speed = round(blast_radius / time_to_full_compromise, 2) if time_to_full_compromise > 0 else 0
        
        if not propagation_path:
            threat_amplification = 1.0
        else:
            max_risk_in_path = max(node["risk_score"] for node in propagation_path)
            trigger_risk = propagation_path[0]["risk_score"]
            threat_amplification = round(max_risk_in_path / trigger_risk, 2) if trigger_risk > 0 else 1.0
        
        infected = set(node["tool_id"] for node in propagation_path)
        edges = [G.edges[edge]["weight"] for edge in G.edges if edge[0] in infected and edge[1] in infected]
        infection_probability = round(sum(edges) / len(edges), 2) if edges else 0.75
        
        risk_summary = f"Attack spreads at {propagation_speed} tools/minute with {infection_probability*100}% infection probability"
        
        return {
            "propagation_speed": propagation_speed,
            "threat_amplification": threat_amplification,
            "infection_probability": infection_probability,
            "risk_summary": risk_summary
        }