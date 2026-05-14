from utils.loader import load_json_data

def get_dashboard_data():
    dashboard = load_json_data('dashboard.json') or load_json_data('risks.json') or {}
    return dashboard
