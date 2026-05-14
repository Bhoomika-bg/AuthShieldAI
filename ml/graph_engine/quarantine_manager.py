class QuarantineManager:
    """
    Manages quarantine states for the graph engine.
    Applies node isolation and updates graph edges when nodes are quarantined.
    """
    
    def apply_quarantine(self, G, tools):
        """
        Updates the graph in place by disabling edges to quarantined nodes.
        Returns a list of actions taken.
        """
        actions = []
        quarantined_nodes = {t["tool_id"] for t in tools if t.get("is_quarantined")}
        
        for u, v, data in G.edges(data=True):
            if u in quarantined_nodes or v in quarantined_nodes:
                data["quarantined"] = True
                data["risk_level"] = "Isolated"
                actions.append(f"Isolated edge {u} -> {v}")
                
        for node in quarantined_nodes:
            if node in G.nodes:
                G.nodes[node]["quarantined"] = True
                G.nodes[node]["glow_color"] = "#808080"
                G.nodes[node]["size"] = 15
                
        return actions
