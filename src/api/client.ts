import { BASE_URL } from '../constants/api';
import type { GameRoom, ScoreEvent } from '../types/mahjong';
import { useSettingsStore } from '../state/useSettingsStore';

/**
 * 后端 API 客户端封装
 * 对接 docs/frontend-api.md 描述的接口
 */

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = useSettingsStore.getState().apiBase || BASE_URL;
  const url = `${base}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include', // 必须带上 cookie 以支持 express-session
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(error.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const apiClient = {
  // 1) 身份初始化
  async auth(name: string): Promise<{ sessionId: string; userName: string }> {
    return request('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  // 2) 房间管理
  async createRoom(name: string, type: 'online' | 'local'): Promise<{ roomId: string }> {
    return request('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ name, type }),
    });
  },

  async getRoom(id: string): Promise<GameRoom> {
    return request(`/api/rooms/${id}`);
  },

  async joinRoom(id: string, name?: string): Promise<GameRoom> {
    return request(`/api/rooms/${id}/join`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  async deleteRoom(id: string): Promise<void> {
    return request(`/api/rooms/${id}`, {
      method: 'DELETE',
    });
  },

  // 3) 记账事件 (REST 版本，WS 模式下建议优先用 WS)
  async addEvent(roomId: string, event: Omit<ScoreEvent, 'id' | 'timestamp' | 'round'>): Promise<void> {
    return request(`/api/rooms/${roomId}/events`, {
      method: 'POST',
      body: JSON.stringify(event),
    });
  },

  async refundEvent(roomId: string, eventId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/events/refund`, {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  },

  async undoEvent(roomId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/events/last`, {
      method: 'DELETE',
    });
  },

  // 4) 状态变更
  async startSummary(roomId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/summary`, {
      method: 'POST',
    });
  },

  async nextRound(roomId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/next-round`, {
      method: 'POST',
    });
  },

  async setDealer(roomId: string, dealerId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/dealer`, {
      method: 'POST',
      body: JSON.stringify({ dealerId }),
    });
  },

  async claimPlayer(roomId: string, playerId: string, userId: string): Promise<void> {
    return request(`/api/rooms/${roomId}/claim`, {
      method: 'POST',
      body: JSON.stringify({ playerId, userId }),
    });
  },
};
