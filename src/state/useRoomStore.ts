import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { GameRoom, ScoreEvent } from "../types/mahjong";
import { roomSync } from "../services/roomSync";
import { apiClient } from "../api/client";

// 将后端事件格式（可能包含 payload）归一化为前端使用的 ScoreEvent
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

export const normalizeEvent = (e: unknown, currentRound?: number): ScoreEvent => {
  const base = isRecord(e) ? e : {};
  const payload = isRecord(base.payload) ? base.payload : {};
  const loserIdsRaw =
    (Array.isArray(payload.loserIds) && payload.loserIds) ||
    (Array.isArray(base.loserIds) && base.loserIds) ||
    [];
  const loserIds = loserIdsRaw as string[];

  return {
    id: (payload.id as string) || (base.id as string) || crypto.randomUUID(),
    type: (payload.type as ScoreEvent["type"]) ||
      (base.type as ScoreEvent["type"]) ||
      "other",
    winnerId: (payload.winnerId as string) || (base.winnerId as string) || "",
    loserIds,
    tiles: (payload.tiles as string[] | undefined) || (base.tiles as string[] | undefined),
    score: (payload.score as number) ?? (base.score as number) ?? 0,
    description:
      (payload.description as string) ||
      (base.description as string) ||
      "",
    timestamp:
      (payload.timestamp as number) ??
      (base.timestamp as number) ??
      (base.createdAt as number) ??
      Date.now(),
    round:
      (payload.round as number) ??
      (base.round as number) ??
      currentRound ??
      1,
  };
};

export const normalizeRoom = (room: unknown): GameRoom => {
  const r = isRecord(room) ? room : {};
  const currentRound = (r.currentRound as number) ?? (r.round as number) ?? 1;
  const events = Array.isArray(r.events)
    ? (r.events as unknown[]).map((evt) => normalizeEvent(evt, currentRound))
    : [];
  type RawPlayer = { id?: string; name?: string; userId?: string };
  const players = Array.isArray(r.players)
    ? (r.players as RawPlayer[]).map((p) => ({
        id: p?.id ?? crypto.randomUUID(),
        name: p?.name ?? "",
        userId: p?.userId,
      }))
    : [];

  return {
    id: (r.id as string) ?? "",
    name: (r.name as string) ?? "",
    type: (r.type as GameRoom["type"]) ?? "local",
    status: (r.status as GameRoom["status"]) ?? "playing",
    players,
    events,
    createdAt: (r.createdAt as number) ?? Date.now(),
    currentRound,
    dealerId:
      (r.dealerId as string) ??
      (players[0]?.id ?? null),
    finishedPlayerIds: Array.isArray(r.finishedPlayerIds)
      ? (r.finishedPlayerIds as string[])
      : [],
    forceShowScores: (r.forceShowScores as boolean) ?? false,
  };
};

interface RoomState {
  rooms: GameRoom[];
  currentRoomId: string | null;
  me: { id: string; name: string } | null;

  // Actions
  setMe: (name: string) => Promise<void>;
  createRoom: (
    name: string,
    playerNames: string[],
    type: "local" | "online"
  ) => Promise<string>;
  joinRoom: (roomId: string, name?: string) => Promise<void>;
  claimPlayerSlot: (roomId: string, playerId: string) => Promise<void>;
  updateRoom: (room: GameRoom) => void;
  fetchRoom: (roomId: string) => Promise<void>;
  toggleScoreVisibility: (roomId: string) => void;
  deleteRoom: (id: string) => Promise<void>;
  setCurrentRoom: (id: string | null) => void;
  addEvent: (
    roomId: string,
    event: Omit<ScoreEvent, "id" | "timestamp" | "round">
  ) => void;
  undoEvent: (roomId: string) => void;
  startSummary: (roomId: string) => void;
  cancelSummary: (roomId: string) => void; // 新增：取消总结回到对局
  toggleReviewMode: (roomId: string, enabled: boolean) => void;
  nextRound: (roomId: string) => void;
  setDealer: (roomId: string, dealerId: string) => void;
  refundEvent: (roomId: string, eventId: string) => void;
  getRoomScores: (roomId: string, round?: number) => Record<string, number>;
}

export const useRoomStore = create<RoomState>()(
  persist(
    (set, get) => ({
      rooms: [],
      currentRoomId: null,
      me: null,

      setMe: async (name) => {
        try {
          const res = await apiClient.auth(name);
          set({ me: { id: res.sessionId, name: res.userName } });
        } catch (e) {
          console.error("Auth failed:", e);
          set({ me: { id: crypto.randomUUID(), name } });
        }
      },

      createRoom: async (name, playerNames, type) => {
        if (type === "online") {
          try {
            const { roomId } = await apiClient.createRoom(name, type);
            const room = normalizeRoom(await apiClient.getRoom(roomId));
            set((state) => ({
              rooms: [...state.rooms, room],
              currentRoomId: roomId,
            }));
            return roomId;
          } catch (e) {
            console.error("Create online room failed:", e);
            throw e;
          }
        }

        const id = crypto.randomUUID();
        const players = playerNames.map((n) => ({
          id: crypto.randomUUID(),
          name: n,
        }));
        const newRoom: GameRoom = {
          id,
          name,
          type,
          status: "playing",
          players,
          events: [],
          createdAt: Date.now(),
          currentRound: 1,
          dealerId: players[0]?.id || null,
          finishedPlayerIds: [],
        };
        set((state) => ({
          rooms: [...state.rooms, newRoom],
          currentRoomId: id,
        }));
        return id;
      },

      joinRoom: async (roomId, name) => {
        try {
          const room = normalizeRoom(
            await apiClient.joinRoom(roomId, name || get().me?.name)
          );
          set((state) => ({
            rooms: state.rooms.find((r) => r.id === roomId)
              ? state.rooms.map((r) => (r.id === roomId ? room : r))
              : [...state.rooms, room],
            currentRoomId: roomId,
          }));
        } catch (e) {
          console.error("Join room failed:", e);
          throw e;
        }
      },

      claimPlayerSlot: async (roomId, playerId) => {
        const { me } = get();
        if (!me) return;

        const room = get().rooms.find((r) => r.id === roomId);
        if (room?.type === "online") {
          try {
            await apiClient.claimPlayer(roomId, playerId, me.id);
          } catch (e) {
            console.error("Claim player failed:", e);
            return;
          }
        }

        set((state) => ({
          rooms: state.rooms.map((r) => {
            if (r.id !== roomId) return r;
            return {
              ...r,
              players: r.players.map((p) =>
                p.id === playerId ? { ...p, userId: me.id } : p
              ),
            };
          }),
        }));
      },

      fetchRoom: async (roomId) => {
        try {
          const room = normalizeRoom(await apiClient.getRoom(roomId));
          get().updateRoom(room);
          console.log("Fetch room success:", room);
        } catch (e) {
          console.error("Fetch room failed:", e);
        }
      },

      updateRoom: (updatedRoom) => {
        const normalized = normalizeRoom(updatedRoom);
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === normalized.id ? normalized : r
          ),
        }));
      },

      toggleScoreVisibility: (roomId) => {
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === roomId ? { ...r, forceShowScores: !r.forceShowScores } : r
          ),
        }));
      },

      deleteRoom: async (id) => {
        const target = get().rooms.find((r) => r.id === id);

        if (target?.type === "online") {
          try {
            await apiClient.deleteRoom(id);
          } catch (e) {
            console.error("Failed to delete online room:", e);
            throw e;
          }
        }

        set((state) => ({
          rooms: state.rooms.filter((r) => r.id !== id),
          currentRoomId:
            state.currentRoomId === id ? null : state.currentRoomId,
        }));
      },

      setCurrentRoom: (id) => set({ currentRoomId: id }),

      addEvent: (roomId, eventData) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        const event: ScoreEvent = {
          ...eventData,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          round: room.currentRound, // 自动记录当前局数
        };

        if (room.type === "online") {
          roomSync.sendAction({ type: "ADD_EVENT", payload: event });
        }

        set((state) => ({
          rooms: state.rooms.map((r) => {
            if (r.id !== roomId) return r;

            const finishedPlayerIds = [...(r.finishedPlayerIds || [])];
            // 如果是胡牌或自摸，将赢家加入已完成列表
            if (event.type === "hu" || event.type === "zimo") {
              if (!finishedPlayerIds.includes(event.winnerId)) {
                finishedPlayerIds.push(event.winnerId);
              }
            }

            return {
              ...r,
              events: [...r.events, event],
              finishedPlayerIds,
            };
          }),
        }));
      },

      undoEvent: (roomId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        if (room.type === "online") {
          roomSync.sendAction({ type: "UNDO_EVENT", payload: null });
        }

        set((state) => ({
          rooms: state.rooms.map((r) => {
            if (r.id !== roomId) return r;
            const lastEvent = r.events[r.events.length - 1];
            if (!lastEvent) return r;

            let finishedPlayerIds = [...(r.finishedPlayerIds || [])];
            // 如果撤销的是胡牌或自摸，尝试从已完成列表移除
            if (lastEvent.type === "hu" || lastEvent.type === "zimo") {
              finishedPlayerIds = finishedPlayerIds.filter(
                (id) => id !== lastEvent.winnerId
              );
            }

            return {
              ...r,
              events: r.events.slice(0, -1),
              finishedPlayerIds,
            };
          }),
        }));
      },

      startSummary: (roomId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        if (room.type === "online") {
          roomSync.sendAction({ type: "START_SUMMARY", payload: null });
        }

        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === roomId
              ? { ...r, status: "summary", forceShowScores: true }
              : r
          ),
        }));
      },

      cancelSummary: (roomId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        if (room.type === "online") {
          roomSync.sendAction({ type: "CANCEL_SUMMARY", payload: null });
        }

        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === roomId ? { ...r, status: "playing" } : r
          ),
        }));
      },

      toggleReviewMode: (roomId, enabled) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        if (room.type === "online") {
          roomSync.sendAction({ type: "TOGGLE_REVIEW", payload: { enabled } });
        }

        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: enabled ? "review" : "playing",
                  forceShowScores: enabled ? true : r.forceShowScores,
                }
              : r
          ),
        }));
      },

      refundEvent: (roomId, eventId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return;

        if (room.type === "online") {
          roomSync.sendAction({ type: "REFUND_EVENT", payload: { eventId } });
        }

        set((state) => ({
          rooms: state.rooms.map((r) => {
            if (r.id !== roomId) return r;
            const targetEvent = r.events.find((e) => e.id === eventId);
            if (!targetEvent) return r;

            // 创建一个反向事件
            const refundEvent: ScoreEvent = {
              id: crypto.randomUUID(),
              type: "other",
              winnerId: targetEvent.winnerId,
              loserIds: targetEvent.loserIds,
              score: -targetEvent.score,
              description: `退杠: ${targetEvent.description}`,
              timestamp: Date.now(),
              round: r.currentRound, // 使用当前局数
            };

            return {
              ...r,
              events: [...r.events, refundEvent],
            };
          }),
        }));
      },

      nextRound: (roomId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (room?.type === "online") {
          roomSync.sendAction({ type: "NEXT_ROUND", payload: null });
        }

        set((state) => ({
          rooms: state.rooms.map((r) => {
            if (r.id !== roomId) return r;

            // 找到下一个庄家（简单轮转）
            const currentIndex = r.players.findIndex(
              (p) => p.id === r.dealerId
            );
            const nextIndex = (currentIndex + 1) % r.players.length;
            const nextDealerId = r.players[nextIndex]?.id || r.players[0]?.id;

            return {
              ...r,
              status: "playing",
              currentRound: r.currentRound + 1,
              dealerId: nextDealerId,
              finishedPlayerIds: [],
              forceShowScores: false, // 开启下一局时重置分数隐藏
            };
          }),
        }));
      },

      setDealer: (roomId, dealerId) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (room?.type === "online") {
          roomSync.sendAction({ type: "SET_DEALER", payload: { dealerId } });
        }

        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === roomId ? { ...r, dealerId } : r
          ),
        }));
      },

      getRoomScores: (roomId, round) => {
        const room = get().rooms.find((r) => r.id === roomId);
        if (!room) return {};

        const scores: Record<string, number> = {};
        room.players.forEach((p) => (scores[p.id] = 0));

        room.events.forEach((e) => {
          // 如果指定了局数，只统计该局分数变化
          if (round !== undefined && e.round !== round) return;

          const loserIds = e.loserIds || [];
          const winnerId = e.winnerId;

          // 赢家加分
          scores[winnerId] =
            (scores[winnerId] || 0) + e.score * loserIds.length;
          // 输家扣分
          loserIds.forEach((lId) => {
            scores[lId] = (scores[lId] || 0) - e.score;
          });
        });

        return scores;
      },
    }),
    {
      name: "mahjong-rooms-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
