import { useUiStore } from '../stores/uiStore';

class SocketService {
  constructor() {
    this.connection = null;
    this.socketId = null;
    this.listeners = [];
  }

  connect(url, flowId) {
    if (!flowId) {
      console.error('A flowId must be provided to connect to the socket service.');
      return;
    }

    this.connection = new WebSocket(url);

    this.connection.onopen = () => {
      //console.log('WebSocket connection established');
      // The backend will now send a 'connected' message with the socketId.
    };

    this.connection.onmessage = (event) => {
      const uiStore = useUiStore();
      const parsedMessage = JSON.parse(event.data);
      const { type, payload } = parsedMessage;

      // Notify all listeners
      this.listeners.forEach(listener => {
        listener(parsedMessage);
      });

      switch (type) {
        case 'connected':
          this.socketId = payload.socketId;
          //console.log(`Socket connected with ID: ${this.socketId}`);
          // Now that we have an ID, subscribe to the flow.
          this.sendMessage({
            type: 'subscribe',
            payload: { flowId },
          });
          break;
        case 'newman-log':
          uiStore.appendRunnerLog(payload);
          break;
        case 'newman-run-complete':
          uiStore.setRunComplete(true, payload.reportUrl);
          break;
      }
    };

    this.connection.onclose = () => {
      //console.log('WebSocket connection closed');
      this.socketId = null;
    };

    this.connection.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  on(listener) {
    this.listeners.push(listener);
  }

  off(listener) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  sendMessage(message) {
    if (this.connection && this.connection.readyState === WebSocket.OPEN) {
      this.connection.send(JSON.stringify(message));
    }
  }
}

export default new SocketService();
