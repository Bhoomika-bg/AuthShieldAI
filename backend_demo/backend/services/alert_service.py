from utils.loader import load_json_data


def _normalize_severity(value):
    return str(value or 'low').strip().lower()


def _normalize_status(is_resolved):
    return 'resolved' if is_resolved else 'open'


def get_alerts():
    alerts = load_json_data('alerts.json') or []
    formatted_alerts = []

    for alert in alerts:
        formatted_alerts.append({
            'id': alert.get('alert_id') or alert.get('id'),
            'tool_id': alert.get('tool_id'),
            'tool_name': alert.get('tool_name'),
            'title': alert.get('title'),
            'description': alert.get('description'),
            'severity': _normalize_severity(alert.get('severity')),
            'source': alert.get('alert_type') or 'AI Detection',
            'recommended_action': alert.get('recommended_action') or alert.get('recommendation') or '',
            'timestamp': alert.get('created_at') or alert.get('timestamp') or '',
            'affectedSystems': [alert.get('tool_name')] if alert.get('tool_name') else [alert.get('tool_id')],
            'status': _normalize_status(alert.get('is_resolved'))
        })

    summary = {
        'critical': sum(1 for a in formatted_alerts if a['severity'] == 'critical'),
        'high': sum(1 for a in formatted_alerts if a['severity'] == 'high'),
        'medium': sum(1 for a in formatted_alerts if a['severity'] == 'medium')
    }

    return {'alerts': formatted_alerts, 'summary': summary}
