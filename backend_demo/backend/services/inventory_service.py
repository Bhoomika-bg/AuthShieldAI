from utils.loader import load_json_data


def _normalize_tool(tool):
    return {
        'id': tool.get('tool_id') or tool.get('id'),
        'name': tool.get('tool_name') or tool.get('name') or tool.get('label'),
        'type': tool.get('category') or tool.get('type') or 'tool',
        'oauth_scopes': tool.get('oauth_scopes') or tool.get('scopes') or [],
        'connectedSystems': tool.get('connected_systems') or tool.get('connectedSystems') or [],
        'inactive_days': tool.get('inactive_days') or tool.get('inactiveDays') or 0,
        'riskScore': tool.get('risk_score') or tool.get('riskScore') or 0,
        'riskLevel': str(tool.get('risk_label') or tool.get('severity') or 'low').strip().lower(),
        'trust_score': tool.get('trust_score') or tool.get('trustScore') or 0,
        'threat_probability': tool.get('threat_probability') or tool.get('threatProbability') or 0,
        'is_quarantined': tool.get('is_quarantined') or tool.get('quarantined') or False,
        'status': 'quarantined' if (tool.get('is_quarantined') or tool.get('quarantined')) else 'active',
        'lastActive': tool.get('lastActive') or tool.get('updated_at') or tool.get('created_at') or '',
        'tokens': len(tool.get('oauth_scopes') or tool.get('scopes') or []),
        'connected_systems': tool.get('connected_systems') or tool.get('connectedSystems') or [],
        'recommendations': tool.get('recommendations') or []
    }


def get_inventory():
    inventory = load_json_data('inventory.json') or []
    normalized = [_normalize_tool(tool) for tool in inventory]
    return {'tools': normalized}
