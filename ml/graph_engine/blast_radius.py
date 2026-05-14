class BlastRadiusEstimator:
    """
    Estimates the potential blast radius and impact percentage for a compromised tool.
    Used by the propagation engine and dashboard logic.
    """
    
    def estimate(self, G, affected_nodes):
        if not G.nodes:
            return 0, 0
            
        blast_radius = len(affected_nodes)
        blast_radius_percentage = round((blast_radius / len(G.nodes)) * 100)
        
        return blast_radius, blast_radius_percentage

    def get_affected_systems(self, G, affected_nodes):
        affected_systems = set()
        for node in affected_nodes:
            if node in G.nodes:
                affected_systems.update(G.nodes[node].get("connected_systems", []))
        return list(affected_systems)
