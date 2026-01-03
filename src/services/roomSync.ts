// src/services/roomSync.ts
// WebSocket 同步逻辑服务层，对接 docs/frontend-api.md

import { WS_URL } from '../constants/api';

type MessageHandler = (data: any) => void;

class RoomSyncService {
  private ws: WebSocket | null = null;
  private handlers: Set<MessageHandler> = new Set();
  private roomId: string | null = null;
  private reconnectTimer: any = null;

  connect(roomId: string) {
    if (this.ws) {
      if (this.roomId === roomId) return;
      this.disconnect();
    }

    this.roomId = roomId;
    const url = `${WS_URL}/ws/rooms/${roomId}`;
    console.log(`[WS] Connecting to: ${url}`);
    
    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log(`[WS] Connected to room: ${roomId}`);
        this.notifyHandlers({ type: 'CONNECTED', roomId });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.notifyHandlers(data);
        } catch (e) {
          console.error('[WS] Failed to parse message:', event.data);
        }
      };

      this.ws.onclose = () => {
        console.log(`[WS] Connection closed for room: ${roomId}`);
        this.ws = null;
        // 简单的重连逻辑
        if (this.roomId === roomId) {
          this.reconnectTimer = setTimeout(() => this.connect(roomId), 3000);
        }
      };

      this.ws.onerror = (error) => {
        console.error('[WS] WebSocket error:', error);
      };
    } catch (e) {
      console.error('[WS] Failed to create WebSocket:', e);
    }
  }

  disconnect() {
    this.roomId = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  // 发送动作
  sendAction(action: { type: string; payload?: any }) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[WS] Action skipped: WebSocket not connected');
      return;
    }

    const message = JSON.stringify({
      type: action.type,
      payload: action.payload,
    });
    
    console.log(`[WS] Sending action: ${action.type}`, action.payload);
    this.ws.send(message);
  }

  subscribe(handler: MessageHandler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private notifyHandlers(message: any) {
    this.handlers.forEach(h => h(message));
  }
}

export const roomSync = new RoomSyncService();
