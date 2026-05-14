/* ================================================================
   API MODULE - MOCK DATA & FUTURE BACKEND INTEGRATION
   ================================================================ */

const API = {
  BASE_URL: '/api',
  MOCK_ENABLED: true, // Set to false when backend is ready
  LATENCY: 200, // Simulate network latency (ms)

  /**
   * Simulate network latency
   */
  _delay() {
    return new Promise(resolve => setTimeout(resolve, this.LATENCY));
  },

  /**
   * Load JSON mock data
   */
  async _loadJSON(path) {
    await this._delay();
    try {
      const response = await fetch(`mock/${path}`);
      if (!response.ok) throw new Error(`Failed to load ${path}`);
      return await response.json();
    } catch (error) {
      console.error(`Error loading mock data: ${path}`, error);
      return null;
    }
  },

  /**
   * Get graph data (nodes & edges)
   */
  async getGraph() {
    if (this.MOCK_ENABLED) {
      const [nodes, edges] = await Promise.all([
        this._loadJSON('graph-nodes.json'),
        this._loadJSON('graph-edges.json')
      ]);
      return { nodes: nodes.nodes || [], edges: edges.edges || [] };
    } else {
      const response = await fetch(`${this.BASE_URL}/graph`);
      return response.json();
    }
  },

  /**
   * Get alerts
   */
  async getAlerts(page = 1, limit = 20) {
    if (this.MOCK_ENABLED) {
      const data = await this._loadJSON('alerts.json');
      const alerts = data.alerts || [];
      const start = (page - 1) * limit;
      const end = start + limit;
      return {
        alerts: alerts.slice(start, end),
        total: alerts.length,
        page,
        limit
      };
    } else {
      const response = await fetch(`${this.BASE_URL}/alerts?page=${page}&limit=${limit}`);
      return response.json();
    }
  },

  /**
   * Get risks & KPI data
   */
  async getRisks() {
    if (this.MOCK_ENABLED) {
      const data = await this._loadJSON('risks.json');
      return data;
    } else {
      const response = await fetch(`${this.BASE_URL}/risks`);
      return response.json();
    }
  },

  /**
   * Get simulation data
   */
  async getSimulation() {
    if (this.MOCK_ENABLED) {
      const data = await this._loadJSON('simulation.json');
      return data;
    } else {
      const response = await fetch(`${this.BASE_URL}/simulation`);
      return response.json();
    }
  },

  /**
   * Start simulation
   */
  async startSimulation() {
    if (this.MOCK_ENABLED) {
      await this._delay();
      return { success: true, simulationId: generateId() };
    } else {
      const response = await fetch(`${this.BASE_URL}/simulation/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    }
  },

  /**
   * Get inventory
   */
  async getInventory(page = 1, limit = 20) {
    if (this.MOCK_ENABLED) {
      const data = await this._loadJSON('inventory.json');
      const tools = data.tools || [];
      const start = (page - 1) * limit;
      const end = start + limit;
      return {
        tools: tools.slice(start, end),
        total: tools.length,
        page,
        limit
      };
    } else {
      const response = await fetch(`${this.BASE_URL}/inventory?page=${page}&limit=${limit}`);
      return response.json();
    }
  },

  /**
   * Get settings & configurations
   */
  async getSettings() {
    if (this.MOCK_ENABLED) {
      const data = await this._loadJSON('settings.json');
      return data;
    } else {
      const response = await fetch(`${this.BASE_URL}/settings`);
      return response.json();
    }
  },

  /**
   * Perform containment action
   */
  async performAction(actionType, targetId, params = {}) {
    if (this.MOCK_ENABLED) {
      await this._delay();
      return {
        success: true,
        actionId: generateId(),
        action: actionType,
        target: targetId,
        timestamp: new Date().toISOString()
      };
    } else {
      const response = await fetch(`${this.BASE_URL}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionType, targetId, ...params })
      });
      return response.json();
    }
  },

  /**
   * Revoke OAuth token
   */
  async revokeToken(tokenId) {
    return this.performAction('revoke-token', tokenId);
  },

  /**
   * Quarantine system
   */
  async quarantineSystem(systemId) {
    return this.performAction('quarantine', systemId);
  },

  /**
   * Notify admin
   */
  async notifyAdmin(threatId, message) {
    return this.performAction('notify', threatId, { message });
  }
};

// Export for use
window.API = API;
