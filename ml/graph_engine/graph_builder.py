import networkx as nx

class GraphBuilder:
    def build(self, tools, connections):
        G = nx.DiGraph()
        for tool in tools:
            G.add_node(tool["tool_id"], **tool)
        for connection in connections:
            G.add_edge(connection["source"], connection["target"], weight=connection["propagation_weight"], **connection)
        adjacency_dict = {node: list(G.neighbors(node)) for node in G.nodes}
        return (G, adjacency_dict)