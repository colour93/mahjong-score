# 前端对接说明（mahjong-score-api）

本文档概述 REST 与 WebSocket 接口、示例请求及状态同步约定，便于前端联调。

## 基础
- Base URL: `http://localhost:3000`
- 会话: 基于 `express-session`，同一浏览器自动复用；跨设备需保持 Cookie。

## REST API

### 1) 身份初始化
- `POST /api/auth`
- Body: `{ "name": "张三" }`
- Resp: `{ "sessionId": "xxxx", "userName": "张三" }`

### 2) 房间管理
- `POST /api/rooms`
  - Body: `{ "name": "晚饭局", "type": "online" | "local" }`
  - Resp: `{ "roomId": "uuid" }`（创建者自动成为房主+首个玩家）
- `GET /api/rooms/:id` → 返回房间全量 `GameRoom`
- `POST /api/rooms/:id/join`
  - Body: `{ "name": "李四" }`（缺省用 session 内姓名）
  - Resp: `GameRoom`
- `DELETE /api/rooms/:id` （仅房主）

### 3) 记账事件
- `POST /api/rooms/:id/events`
  - Body: `{ "type": "HU", "payload": { ...自定义 } }`
- `POST /api/rooms/:id/events/refund`
  - Body: `{ "eventId": "待退的原事件ID" }`
- `DELETE /api/rooms/:id/events/last` 撤销最后一笔

### 4) 状态变更
- `POST /api/rooms/:id/summary` 进入结算态（`status = summary`）
- `POST /api/rooms/:id/next-round` 开启下一局（重置结算态，轮换庄家）
- `POST /api/rooms/:id/dealer`
  - Body: `{ "dealerId": "player-uuid" }`
- `POST /api/rooms/:id/claim`
  - Body: `{ "playerId": "player-uuid", "userId": "前端用户标识" }`

### 响应与错误
- 成功: 200/201 + JSON
- 常见错误: `400` 参数缺失，`403` 权限/未加入，`404` 房间或玩家不存在

## WebSocket

- URL: `ws://localhost:3000/ws/rooms/:roomId`
- 同域带上 REST 生成的 session Cookie，服务端可识别 session。

### 客户端发送（Actions）
- `{"type":"ADD_EVENT","payload":{"type":"HU","score":8}}`
- `{"type":"UNDO_EVENT"}`
- `{"type":"REFUND_EVENT","payload":{"eventId":"..."} }`
- `{"type":"START_SUMMARY"}`
- `{"type":"NEXT_ROUND"}`
- `{"type":"SET_DEALER","payload":{"dealerId":"player-uuid"}}`
- `{"type":"CLAIM_PLAYER","payload":{"playerId":"player-uuid","userId":"u123"}}`

### 服务端广播（Broadcast）
- `{"type":"ROOM_UPDATED","payload": GameRoom}`
- `{"type":"ERROR","payload":{"message":"..."} }`

## 数据模型（简版）
```ts
type RoomStatus = "playing" | "summary";
interface Player { id: string; name: string; sessionId: string; userId?: string; }
interface ScoreEvent {
  id: string; type: string; payload?: Record<string, unknown>;
  createdBy: string; createdAt: number; refunded?: boolean; refundFor?: string;
}
interface GameRoom {
  id: string; name: string; hostId: string; type: "local" | "online";
  status: RoomStatus; players: Player[]; events: ScoreEvent[];
  dealerId?: string; round?: number; forceShowScores?: boolean;
  finishedPlayerIds?: string[]; createdAt: number;
}
```

## 前端快速示例
```ts
// REST 示例
await fetch("/api/auth", { method:"POST", body: JSON.stringify({ name:"阿东" }), headers:{ "Content-Type":"application/json" } });
const { roomId } = await (await fetch("/api/rooms", { method:"POST", body: JSON.stringify({ name:"周末局" }), headers:{ "Content-Type":"application/json" } })).json();
await fetch(`/api/rooms/${roomId}/join`, { method:"POST", body: JSON.stringify({ name:"小王" }), headers:{ "Content-Type":"application/json" } });

// WS 示例
const ws = new WebSocket(`ws://localhost:3000/ws/rooms/${roomId}`);
ws.onmessage = (ev) => console.log("ws:", ev.data);
ws.onopen = () => ws.send(JSON.stringify({ type:"ADD_EVENT", payload:{ type:"HU", score:4 } }));
```

## 协作建议
- 在加入房间后再发送 WS 动作，避免 “请先加入房间” 错误。
- 结算态（`status=summary`）时，前端应展示遮罩并允许发 `NEXT_ROUND` 切回进行态。

