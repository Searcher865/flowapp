const WebSocket = require('ws');
const logger = require('../config/logger');
const { v4: uuidv4 } = require('uuid');

let instance = null;

class WebSocketManager {
  constructor(server) {
    if (instance) {
      return instance;
    }

    this.wss = new WebSocket.Server({ server });
    this.flowSubscriptions = new Map();
    this.clients = new Map(); // Map<socketId, WebSocket>

    this.wss.on('connection', this._handleConnection.bind(this));
    logger.info('WebSocketManager initialized');
    instance = this;
  }

  static getInstance() {
    if (!instance) {
      throw new Error('WebSocketManager not initialized');
    }
    return instance;
  }

  _handleConnection(ws) {
    const socketId = uuidv4();
    ws.id = socketId;
    this.clients.set(socketId, ws);

    logger.info(`Client connected with socketId: ${socketId}`);
    ws.send(JSON.stringify({ type: 'connected', payload: { socketId } }));

    ws.on('message', (message) => this._handleMessage(ws, message));
    ws.on('close', () => this._handleClose(ws));
    ws.on('error', (error) => logger.error('WebSocket error:', error));
  }

  _handleMessage(ws, message) {
    try {
      const parsedMessage = JSON.parse(message);
      const { type, payload } = parsedMessage;

      if (type === 'subscribe') {
        this._subscribe(ws, payload.flowId);
        return;
      }

      this._broadcast(ws, message);

    } catch (error) {
      logger.error(`Failed to handle WebSocket message: ${error.message}`);
    }
  }

  _handleClose(ws) {
    this.clients.delete(ws.id);
    this._unsubscribe(ws);
    logger.info(`Client disconnected with socketId: ${ws.id}`);
  }

  _subscribe(ws, flowId) {
    if (!flowId) return;

    this._unsubscribe(ws);

    if (!this.flowSubscriptions.has(flowId)) {
      this.flowSubscriptions.set(flowId, new Set());
    }
    this.flowSubscriptions.get(flowId).add(ws);
    ws.flowId = flowId;

    logger.info(`Client ${ws.id} subscribed to flow ${flowId}`);
  }

  _unsubscribe(ws) {
    const { flowId } = ws;
    if (flowId && this.flowSubscriptions.has(flowId)) {
      this.flowSubscriptions.get(flowId).delete(ws);
      logger.info(`Client ${ws.id} unsubscribed from flow ${flowId}`);
    }
  }

  _broadcast(ws, message) {
    const { flowId } = ws;
    if (flowId && this.flowSubscriptions.has(flowId)) {
      const room = this.flowSubscriptions.get(flowId);
      room.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(message.toString());
        }
      });
    }
  }

  broadcastToAll(message, excludeSocketId = null) {
    const messageString = JSON.stringify(message);
    this.clients.forEach((client, socketId) => {
      if (socketId !== excludeSocketId && client.readyState === WebSocket.OPEN) {
        client.send(messageString);
      }
    });
  }

  sendMessageToClient(socketId, type, payload) {
    const client = this.clients.get(socketId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type, payload }));
    }
  }
}

module.exports = WebSocketManager;
