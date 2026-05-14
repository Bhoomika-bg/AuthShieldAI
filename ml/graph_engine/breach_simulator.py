from collections import deque

class BreachSimulator:
    def simulate(self, G, trigger_tool_id):
        if trigger_tool_id not in G:
            return {"error": "Trigger tool not found"}
        
        queue = deque([trigger_tool_id])
        visited = {trigger_tool_id}
        propagation_steps = []
        layer = 0
        time_elapsed = 0
        blocked_nodes = set()
        attack_paths = []
        containment_actions = []
        
        while queue:
            next_queue = deque()
            current_wave = []
            for node in queue:
                node_data = G.nodes[node]
                step = {
                    "tool_id": node,
                    "tool_name": node_data.get("name", ""),
                    "layer": layer,
                    "time_to_compromise": time_elapsed,
                    "risk_score": node_data.get("risk_score", 0),
                    "threat_probability": node_data.get("threat_probability", 0),
                    "is_quarantined": node_data.get("is_quarantined", False),
                }
                current_wave.append(step)
                propagation_steps.append(step)

                for neighbor in G.neighbors(node):
                    neighbor_data = G.nodes[neighbor]
                    if neighbor in visited:
                        continue
                    if neighbor_data.get("is_quarantined"):
                        blocked_nodes.add(neighbor)
                        containment_actions.append({
                            "tool_id": neighbor,
                            "action": "Blocked by Quarantine",
                            "time": time_elapsed
                        })
                        continue

                    risk_score = neighbor_data.get("risk_score", 0)
                    threat_probability = neighbor_data.get("threat_probability", 0)
                    propagation_score = min(1.0, max(0.0, (risk_score * 0.6 + threat_probability * 0.4) / 100))
                    if propagation_score >= 0.25:
                        visited.add(neighbor)
                        next_queue.append(neighbor)
                        attack_paths.append({"source": node, "target": neighbor, "layer": layer})
            
            layer += 1
            time_elapsed += 20
            queue = next_queue
        
        affected_systems = set()
        for node in visited:
            affected_systems.update(G.nodes[node].get("connected_systems", []))
        affected_systems = list(affected_systems)
        
        return {
            "trigger_tool_id": trigger_tool_id,
            "trigger_tool_name": G.nodes[trigger_tool_id].get("name", ""),
            "propagation_path": propagation_steps,  # Keep for backward compatibility
            "propagation_steps": propagation_steps,
            "infected_nodes": list(visited),
            "blocked_nodes": list(blocked_nodes),
            "attack_paths": attack_paths,
            "containment_actions": containment_actions,
            "blast_radius": len(visited),
            "blast_radius_percentage": round(len(visited) / len(G.nodes) * 100) if G.nodes else 0,
            "affected_systems": affected_systems,
            "time_to_full_compromise": time_elapsed,
            "total_tools_infected": len(visited),
            "layers": layer,
        }