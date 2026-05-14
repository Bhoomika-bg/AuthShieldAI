import networkx as nx

class GraphBuilder:
    def build(self, tools, connections):
        G = nx.DiGraph()
        for tool in tools:
            risk_score = tool.get("risk_score", 0)
            is_quarantined = tool.get("is_quarantined", False)
            
            if is_quarantined:
                glow_color = "#808080"
                size = 15
            elif risk_score >= 80:
                glow_color = "#FF4444"
                size = 30
            elif risk_score >= 60:
                glow_color = "#FF8C00"
                size = 25
            elif risk_score >= 40:
                glow_color = "#FFD700"
                size = 20
            else:
                glow_color = "#00C851"
                size = 15

            # Prepare node attributes by avoiding duplicate keys with **tool
            node_attrs = {
                "id": tool["tool_id"],
                "label": tool.get("name", "Unknown"),
                "type": tool.get("category", "General"),
                "risk_level": tool.get("risk_label", "Low"),
                "quarantined": is_quarantined,
                "glow_color": glow_color,
                "size": size,
            }
            # Update with all existing tool properties (which already has risk_score)
            for k, v in tool.items():
                if k not in node_attrs:
                    node_attrs[k] = v

            G.add_node(tool["tool_id"], **node_attrs)

        for connection in connections:
            source = connection["source"]
            target = connection["target"]
            is_quarantined = False
            if source in G.nodes and target in G.nodes:
                is_quarantined = G.nodes[source].get("quarantined", False) or G.nodes[target].get("quarantined", False)
                
            weight = connection.get("propagation_weight", 0.5)
            
            edge_attrs = {
                "source": source,
                "target": target,
                "weight": weight, 
                "risk_level": "High" if weight > 0.7 else ("Medium" if weight > 0.4 else "Low"),
                "quarantined": is_quarantined,
            }
            for k, v in connection.items():
                if k not in edge_attrs:
                    edge_attrs[k] = v
                    
            G.add_edge(source, target, **edge_attrs)
                       
        adjacency_dict = {node: list(G.neighbors(node)) for node in G.nodes}
        return (G, adjacency_dict)