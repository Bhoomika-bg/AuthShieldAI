from utils.loader import load_json_data, save_json_data
from utils.helpers import get_current_timestamp


def get_simulation_data():
    return load_json_data('simulation.json') or {}


def _normalize_tool_name(tool_id, nodes):
    for node in nodes:
        if node.get('id') == tool_id or node.get('tool_id') == tool_id:
            return node.get('name') or node.get('tool_name') or tool_id
    return tool_id


def run_simulation(compromised_tool: str):
    simulation = load_json_data('simulation.json') or {}
    graph = load_json_data('graph.json') or {}
    nodes = graph.get('nodes', []) or load_json_data('graph_nodes.json') or []
    trigger_tool = compromised_tool or simulation.get('trigger_tool_id')
    tool_name = _normalize_tool_name(trigger_tool, nodes)

    compromised_path = simulation.get('propagation_path', []) or []
    infected_nodes = [item.get('tool_id') if isinstance(item, dict) else item for item in compromised_path]
    affected_systems = simulation.get('affected_systems', []) or []
    blast_radius = simulation.get('blast_radius', len(infected_nodes))

    timeline = [
        {
            'time': 0,
            'status': 'compromise',
            'event': f'Compromise begins at {tool_name}',
            'description': 'OAuth token misuse detected on the compromised integration.',
            'affected': [trigger_tool]
        },
        {
            'time': 5000,
            'status': 'propagation',
            'event': 'Propagation detected',
            'description': 'Threat is moving laterally through connected services.',
            'affected': infected_nodes
        },
        {
            'time': 10000,
            'status': 'containment',
            'event': 'Containment triggered',
            'description': 'Automated quarantine and token revocation are executed.',
            'affected': [trigger_tool]
        }
    ]

    result = {
        'status': 'completed',
        'compromised_tool': trigger_tool,
        'compromised_tool_name': tool_name,
        'propagation_path': compromised_path,
        'infected_nodes': infected_nodes,
        'affected_systems': affected_systems,
        'blast_radius': blast_radius,
        'blast_radius_percentage': simulation.get('blast_radius_percentage', 0),
        'time_to_full_compromise': simulation.get('time_to_full_compromise', 0),
        'total_tools_infected': simulation.get('total_tools_infected', len(infected_nodes)),
        'containment_actions': simulation.get('containment_actions', []),
        'timeline': timeline,
        'timestamp': get_current_timestamp(),
        'summary': {
            'duration': simulation.get('time_to_full_compromise', 0),
            'systems_compromised': len(infected_nodes),
            'actions_taken': len(simulation.get('containment_actions', [])) or 1,
            'recommended_actions': simulation.get('containment_actions', []) or ['Quarantine the compromised tool', 'Revoke stale OAuth tokens']
        }
    }

    save_json_data('simulation_result.json', result)
    return result
