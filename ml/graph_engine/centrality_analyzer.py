import networkx as nx

class CentralityAnalyzer:
    def analyze(self, G):
        degree = nx.degree_centrality(G)
        between = nx.betweenness_centrality(G)
        centrality_scores = {}
        for node in G.nodes:
            score = (degree[node] + between[node]) / 2 * 100
            centrality_scores[node] = round(score)
        return centrality_scores
    
    def get_critical_nodes(self, G, top_n=3):
        scores = self.analyze(G)
        sorted_nodes = sorted(scores, key=scores.get, reverse=True)
        return sorted_nodes[:top_n]