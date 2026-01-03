# 后端接入规划方案 (Express + Session)

## 1. 技术栈
*   **框架**: Express.js
*   **会话管理**: `express-session` (内存存储，不持久化)
*   **通信**: RESTful API
*   **部署**: 可运行于 Node.js 环境

## 2. 核心概念
*   **房间 (Room)**: 存储在服务器内存中的对象。
*   **玩家 (Player)**: 对应一个 Session ID。
*   **房主 (Host)**: 第一个创建房间的玩家，拥有管理权限。

## 3. 数据结构 (内存存储)
```javascript
let rooms = {
  "room-uuid": {
    id: "uuid",
    name: "房间名",
    hostId: "session-id-1",
    players: [
      { id: "p1-uuid", name: "张三", sessionId: "session-id-1" },
      // ...
    ],
    events: [],
    createdAt: Date.now()
  }
};
```

## 4. API 接口设计

### 房间管理
*   `POST /api/rooms`: 创建房间 (返回 roomId)
*   `GET /api/rooms/:id`: 获取房间详情 (包含玩家、分数、流水)
*   `POST /api/rooms/:id/join`: 加入房间 (输入姓名)
*   `DELETE /api/rooms/:id`: 解散房间 (仅限房主)

### 记账操作
*   `POST /api/rooms/:id/events`: 提交一笔流水 (胡/杠等)
*   `POST /api/rooms/:id/events/refund`: 退还一笔杠分 (需传原 eventId)
*   `DELETE /api/rooms/:id/events/last`: 撤销最后一笔流水

### 状态变更
*   `POST /api/rooms/:id/next-round`: 开启下一局
*   `POST /api/rooms/:id/dealer`: 设置庄家

## 5. WebSocket (在线模式实时同步)
在线房间模式下，前端将与后端建立 WebSocket 连接，实现记账事件的实时广播。

### 5.1 连接地址
`ws://your-backend-api/ws/rooms/:roomId`

### 5.2 消息格式 (JSON)
所有消息包含 `type` 字段区分类型。

#### 客户端发送 (Actions)
*   `{ "type": "ADD_EVENT", "payload": ScoreEvent }`: 提交新记账。
*   `{ "type": "UNDO_EVENT" }`: 撤销上一笔。
*   `{ "type": "REFUND_EVENT", "payload": { "eventId": string } }`: 发起退杠。
*   `{ "type": "START_SUMMARY" }`: 进入总结阶段。
*   `{ "type": "CANCEL_SUMMARY" }`: 取消总结回到对局。
*   `{ "type": "TOGGLE_REVIEW", "payload": { "enabled": boolean } }`: 开启/关闭复盘模式。
*   `{ "type": "NEXT_ROUND" }`: 开启下一局（结束总结）。
*   `{ "type": "SET_DEALER", "payload": { "dealerId": string } }`: 切换庄家。
*   `{ "type": "CLAIM_PLAYER", "payload": { "playerId": string, "userId": string } }`: 玩家认领位置。

#### 服务端广播 (Broadcast)
*   `{ "type": "ROOM_UPDATED", "payload": GameRoom }`: 推送全量房间状态。
*   `{ "type": "ERROR", "payload": { "message": string } }`: 错误提示。

## 6. 数据模型变更 (Data Model Updates)
```typescript
interface Player {
  id: string;
  name: string;
  userId?: string; // 用户唯一标识，用于在线模式绑定
}

interface GameRoom {
  id: string;
  name: string;
  type: 'local' | 'online';
  status: 'playing' | 'summary' | 'review'; // 房间生命周期状态
  // ... 其他字段
}
```

## 7. 结算与复盘逻辑 (Summary & Review Phase)
*   **总结阶段**: 点击“下一局”触发 `START_SUMMARY`，所有人弹出结算总结。
*   **复盘模式**: 点击复盘按钮触发 `TOGGLE_REVIEW`，所有人进入复盘视图，支持按局查看历史流水。
*   **同步**: 所有阶段变更都通过 WS 广播，确保所有玩家看到的页面状态（对局/总结/复盘）完全一致。
*   **持久化**: 前端通过 Zustand Persist 插件将 `rooms` 数据持久化在 `localStorage`。即使是 `online` 模式，前端也会缓存所有接收到的流水记录，实现“去中心化”的本地数据备份。

## 7. 多人协作协议 (Multi-User Collaboration)
*   **身份识别**: 首次访问后端通过 `POST /api/auth` 提交姓名，获取 Session。
*   **槽位绑定**: 加入房间时，玩家需要选择（或由房主分配）房间内的一个 Slot ID。
*   **权限控制**: 
    *   房主模式: 房主可以操作所有人的记账。
    *   联机模式: 建议保留房主/管理员代记账权限，普通玩家仅能提交自己的相关记录（需后端验证）。

## 8. 分数可见性逻辑 (Score Visibility)
*   **默认隐藏**: 进入新局时，`forceShowScores` 为 `false`。
*   **结算显示**: 
    *   离线房间: 房主点击眼睛图标切换。
    *   在线房间: 当房间内 `finishedPlayerIds.length >= players.length - 1` 时，前端自动显示分数；或后端广播 `ROOM_UPDATED` 且 `forceShowScores: true` 时显示。

