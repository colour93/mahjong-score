export type MahjongTile = string; // 例如 '1m', '2m', '1s', '2s', '1t', '2t', 'Z1' 等

export interface Player {
  id: string;
  name: string;
  userId?: string; // 新增：用于在线模式绑定用户身份
}

export interface ScoreEvent {
  id: string;
  type: 'hu' | 'gang' | 'zimo' | 'other';
  winnerId: string;
  loserIds: string[]; // 可能是多个人（如刮风下雨）
  tiles?: string[]; // 胡牌牌型（可为空）
  score: number;
  description: string;
  timestamp: number;
  round: number; // 新增：记录所属局数
}

export interface GameRoom {
  id: string;
  name: string;
  type: 'local' | 'online';
  status: 'playing' | 'summary' | 'review'; // 新增：支持复盘模式
  players: Player[];
  events: ScoreEvent[];
  createdAt: number;
  currentRound: number;
  dealerId: string | null;
  finishedPlayerIds?: string[];
  forceShowScores?: boolean;
}

export interface FanRule {
  name: string;
  fan: number;
  description: string;
  example?: string[];
}

export interface ScoreResult {
  totalFan: number;
  score: number;
  details: FanRule[];
  errors?: string[];
  isWinningHand?: boolean;
}

