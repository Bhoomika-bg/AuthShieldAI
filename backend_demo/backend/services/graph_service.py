from utils.loader import load_json_data


def _normalize_risk(value):
    if value is None:
        return 'safe'
    return str(value).strip().lower()


def _load_graph_fallback():
    nodes = load_json_data('graph_nodes.json') or []
    edges = load_json_data('graph_edges.json') or []
    return nodes, edges


def get_graph_data():
    graph = load_json_data('graph.json') or {}
    nodes = graph.get('nodes', []) or []
    edges = graph.get('edges', []) or graph.get('links', []) or []

    if not nodes and not edges:
        nodes, edges = _load_graph_fallback()

    for node in nodes:
        node['riskLevel'] = 'quarantined' if node.get('is_quarantined') or node.get('quarantined') else _normalize_risk(node.get('risk_level') or node.get('risk_label') or node.get('risk_score') or node.get('severity'))
        node['scopes'] = node.get('oauth_scopes') or node.get('scopes') or []
        node['connectedSystems'] = node.get('connected_systems') or node.get('connectedSystems') or []
        node['blastRadius'] = node.get('blast_radius') or node.get('blast_radius_estimate') or 0
        node['name'] = node.get('name') or node.get('tool_name') or node.get('label') or node.get('id')

    for edge in edges:
        edge['riskLevel'] = 'quarantined' if edge.get('quarantined') else _normalize_risk(edge.get('risk_level') or edge.get('trust_level') or edge.get('status'))
        edge['source'] = edge.get('source')
        edge['target'] = edge.get('target')

    analytics = {
        'total_nodes': len(nodes),
        'total_edges': len(edges),
        'high_risk_nodes': sum(1 for n in nodes if n.get('riskLevel') in ('high', 'critical')), 
        'quarantined_nodes': sum(1 for n in nodes if n.get('riskLevel') == 'quarantined')
    }

    return {
        'nodes': nodes,
        'edges': edges,
        'analytics': analytics,
        'trigger_tool_id': graph.get('trigger_tool_id')
    }
