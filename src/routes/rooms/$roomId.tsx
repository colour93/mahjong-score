import React, { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Typography,
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  IconButton,
  Alert,
  Divider,
  Skeleton,
} from "@mui/material";
import { Grid } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import HistoryIcon from "@mui/icons-material/History";
import UndoIcon from "@mui/icons-material/Undo";
import SportsScoreIcon from "@mui/icons-material/SportsScore";
import GavelIcon from "@mui/icons-material/Gavel";
import SettingsIcon from "@mui/icons-material/Settings";
import PreviewIcon from "@mui/icons-material/Preview";
import { useRoomStore } from "../../state/useRoomStore";
import { useNotificationStore } from "../../state/useNotificationStore";
import { useSettingsStore } from "../../state/useSettingsStore";
import { TileSelector } from "../../components/TileSelector";
import { HandDisplay } from "../../components/HandDisplay";
import { ScoreDetails } from "../../components/ScoreDetails";
import { SichuanRules } from "../../rules/sichuan";
import { roomSync } from "../../services/roomSync";

import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

export const Route = createFileRoute("/rooms/$roomId")({
  component: RoomDetail,
});

function RoomSkeleton() {
  return (
    <Box sx={{ py: 2 }}>
      {/* 顶部导航 Skeleton */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          mb: 2,
          gap: 1,
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Skeleton variant="circular" width={34} height={34} />
          <Box>
            <Skeleton variant="text" width={120} height={24} />
            <Skeleton variant="text" width={60} height={16} />
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Skeleton variant="circular" width={34} height={34} />
          <Skeleton variant="circular" width={34} height={34} />
          <Skeleton
            variant="rectangular"
            width={80}
            height={32}
            sx={{ borderRadius: 2 }}
          />
          <Skeleton
            variant="rectangular"
            width={80}
            height={32}
            sx={{ borderRadius: 2 }}
          />
        </Box>
      </Box>

      {/* 分数看板 Skeleton */}
      <Paper sx={{ p: 1.5, mb: 2 }} elevation={0} variant="outlined">
        <Grid container spacing={1}>
          {[1, 2, 3, 4].map((i) => (
            <Grid size={{ xs: 3 }} key={i}>
              <Box sx={{ textAlign: "center", p: 0.5 }}>
                <Skeleton variant="text" width="60%" sx={{ mx: "auto" }} />
                <Skeleton
                  variant="text"
                  width="40%"
                  height={32}
                  sx={{ mx: "auto" }}
                />
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* 操作区 Skeleton */}
      <Box sx={{ mb: 3, display: "flex", gap: 1 }}>
        <Skeleton
          variant="rectangular"
          width="100%"
          height={56}
          sx={{ borderRadius: 2 }}
        />
        <Skeleton
          variant="rectangular"
          width="100%"
          height={56}
          sx={{ borderRadius: 2 }}
        />
        <Skeleton
          variant="rectangular"
          width="100%"
          height={56}
          sx={{ borderRadius: 2 }}
        />
      </Box>

      {/* 流水列表 Skeleton */}
      <Paper sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 2, gap: 1 }}>
          <Skeleton variant="circular" width={24} height={24} />
          <Skeleton variant="text" width={100} height={24} />
        </Box>
        {[1, 2, 3].map((i) => (
          <Box key={i} sx={{ py: 1, borderBottom: "1px solid #eee" }}>
            <Skeleton variant="text" width="100%" height={40} />
          </Box>
        ))}
      </Paper>
    </Box>
  );
}

function RoomDetail() {
  const { roomId } = Route.useParams();
  const {
    rooms,
    addEvent,
    undoEvent,
    refundEvent,
    nextRound,
    startSummary,
    cancelSummary,
    toggleReviewMode,
    setDealer,
    updateRoom,
    fetchRoom,
    claimPlayerSlot,
    toggleScoreVisibility,
    getRoomScores,
    me,
  } = useRoomStore();
  const { notify } = useNotificationStore();
  const room = rooms.find((r) => r.id === roomId);
  const scores = getRoomScores(roomId);
  const [isLoading, setIsLoading] = useState(!room);
  const { apiBase, setApiBase } = useSettingsStore();
  const [copyTip, setCopyTip] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [apiDialogOpen, setApiDialogOpen] = useState(false);
  const roomType = room?.type;
  const hasRoom = !!room;

  // 初始加载在线房间数据
  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      // 在线房间或本地无缓存时拉取一次最新数据
      if (roomType === "online" || !hasRoom) {
        if (!hasRoom) setIsLoading(true); // 仅无数据时显示骨架屏
        await fetchRoom(roomId);
        if (!cancelled) setIsLoading(false);
      } else {
        // 本地已有数据（离线/已缓存），不必强制 skeleton
        setIsLoading(false);
      }
    };
    loadData();
    return () => {
      cancelled = true;
    };
  }, [roomId, roomType, hasRoom, fetchRoom]);

  // 检查当前用户是否已绑定槽位
  const myPlayerId = useMemo(() => {
    if (!room || !me) return null;
    return room.players.find((p) => p.userId === me.id)?.id || null;
  }, [room, me]);

  // 分数显示控制逻辑：离线模式看 forceShowScores，在线模式看是否全员结束或 forceShowScores
  const shouldShowScores = useMemo(() => {
    if (!room) return false;
    if (room.type === "local") return !!room.forceShowScores;
    // 在线模式：当已有 3 个人和牌（四川麻将血战到底）或者强制显示时可见
    const isRoundFinished =
      (room.finishedPlayerIds || []).length >= room.players.length - 1;
    return isRoundFinished || !!room.forceShowScores;
  }, [room]);

  // WebSocket 同步逻辑
  useEffect(() => {
    if (room?.type === "online") {
      roomSync.connect(roomId);

      const unsubscribe = roomSync.subscribe((msg) => {
        if (msg.type === "ROOM_UPDATED") {
          if (msg.payload && msg.payload.id === roomId) {
            updateRoom(msg.payload);
          }
        }
      });

      return () => {
        unsubscribe();
        roomSync.disconnect();
      };
    }
  }, [roomId, room?.type, updateRoom]);

  const [open, setOpen] = useState(false);
  const handleExport = () => {
    if (!room) return;
    const blob = new Blob([JSON.stringify(room, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `room-${room.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result as string);
        updateRoom(json);
        notify("导入成功", "success");
      } catch (err) {
        console.error("Import failed", err);
        notify("导入失败，文件格式不正确", "error");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 本局总结显示逻辑：全局状态驱动
  const summaryOpen = useMemo(() => room?.status === "summary", [room?.status]);
  const isReviewMode = useMemo(() => room?.status === "review", [room?.status]);

  // 按局分组的所有流水（用于复盘）
  const groupedEvents = useMemo(() => {
    if (!room) return {};
    const groups: Record<number, typeof room.events> = {};
    room.events.forEach((e) => {
      const r = e.round || 1;
      if (!groups[r]) groups[r] = [];
      groups[r].push(e);
    });
    return groups;
  }, [room]);

  // 本局流水
  const currentRoundEvents = useMemo(() => {
    if (!room) return [];
    return room.events.filter((e) => e.round === room.currentRound);
  }, [room]);

  // 本局得分总结
  const currentRoundScores = useMemo(() => {
    return getRoomScores(roomId, room?.currentRound);
  }, [roomId, room?.currentRound, getRoomScores]);

  const handleClaim = async (playerId: string) => {
    await claimPlayerSlot(roomId, playerId);
  };

  const handleOpenSummary = () => {
    startSummary(roomId);
  };

  const handleConfirmNextRound = () => {
    nextRound(roomId);
  };

  const [eventType, setEventType] = useState<
    "hu" | "gang" | "zimo" | "weiting"
  >("hu");
  const [gangType, setGangType] = useState<"guafeng" | "xiayu">("guafeng");

  // 胡牌相关的状态
  const [selectedTiles, setSelectedTiles] = useState<string[]>([]);
  const [winnerId, setWinnerId] = useState("");
  const [loserId, setLoserId] = useState("");
  const [baseScore, setBaseScore] = useState(1);
  const [fanCount, setFanCount] = useState(0);
  const recalcFan = (tiles: string[], type: typeof eventType) => {
    if (type === "hu" || type === "zimo") {
      const result = SichuanRules.analyzeHand(tiles);
      return result?.totalFan ?? 0;
    }
    return fanCount;
  };

  // 模式状态
  const [mode, setMode] = useState<"host" | "online">("host");

  const analysisResult = useMemo(() => {
    if (eventType === "hu" || eventType === "zimo") {
      if (selectedTiles.length === 0) return null;
      return SichuanRules.analyzeHand(selectedTiles);
    }
    return null;
  }, [selectedTiles, eventType]);

  // 在线模式兜底：当前玩家是否已在本局胡牌（或自摸）
  const isSelfFinished = useMemo(() => {
    if (!room || !myPlayerId) return false;
    if ((room.finishedPlayerIds || []).includes(myPlayerId)) return true;
    const huInRound = room.events.some(
      (e) =>
        e.round === room.currentRound &&
        (e.type === "hu" || e.type === "zimo") &&
        e.winnerId === myPlayerId
    );
    return huInRound;
  }, [room, myPlayerId]);

  // 当有牌型时，番数由牌型决定；无牌型时保持手动选择
  if (isLoading && !room) return <RoomSkeleton />;
  if (!room)
    return (
      <Typography sx={{ p: 4, textAlign: "center" }}>房间未找到</Typography>
    );

  const handleOpenDialog = (type: "hu" | "gang" | "zimo" | "weiting") => {
    // 在线模式权限检查
    if (room.type === "online") {
      if (!myPlayerId) {
        notify("请先认领您的位置", "warning");
        return;
      }
      if (isSelfFinished) {
        notify("您本局已和牌，无法继续操作", "warning");
        return;
      }
      // 默认操作者为本人
      setWinnerId(myPlayerId);
    }

    setEventType(type);
    setSelectedTiles([]);
    setLoserId("");
    setFanCount(type === "gang" ? 1 : recalcFan([], type));
    setOpen(true);
  };

  const handleAddEvent = () => {
    if (!winnerId) return;

    const finalScore = baseScore * Math.pow(2, fanCount);
    let losers: string[] = [];
    let description = "";

    if (eventType === "zimo") {
      // 自摸：所有未和牌的非赢家玩家
      losers = room.players
        .filter(
          (p) =>
            p.id !== winnerId && !(room.finishedPlayerIds || []).includes(p.id)
        )
        .map((p) => p.id);
      description = `自摸 (${fanCount}番)`;
    } else if (eventType === "gang") {
      if (gangType === "xiayu") {
        // 下雨：所有未和牌的非赢家玩家
        losers = room.players
          .filter(
            (p) =>
              p.id !== winnerId &&
              !(room.finishedPlayerIds || []).includes(p.id)
          )
          .map((p) => p.id);
        description = `下雨 (暗杠/弯杠) +1番`;
      } else {
        if (!loserId) return;
        losers = [loserId];
        description = `刮风 (点杠) +1番`;
      }
    } else if (eventType === "weiting") {
      // 手向输入退杠逻辑已废弃，现在直接在流水中操作
      setOpen(false);
      return;
    } else {
      // 点炮
      if (!loserId) return;
      losers = [loserId];
      description = `点炮 (${fanCount}番)`;
    }

    addEvent(roomId, {
      type: eventType,
      winnerId,
      loserIds: losers,
      tiles: eventType === "hu" || eventType === "zimo" ? selectedTiles : undefined,
      score: finalScore,
      description,
    });

    setOpen(false);
  };

  const handleRefundKong = (eventId: string) => {
    if (window.confirm("确定要对该笔杠分进行退还吗？(未听退杠)")) {
      refundEvent(roomId, eventId);
    }
  };

  return (
    <Box sx={{ py: 2 }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={handleImport}
      />
      {/* 顶部导航 */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          mb: 2,
          gap: 1,
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton component={Link} to="/rooms" size="small">
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <Box>
            <Typography variant="h6" fontWeight="bold" sx={{ lineHeight: 1.2 }}>
              {room.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              第 {room.currentRound} 局
            </Typography>
          </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={async () => {
                await navigator.clipboard.writeText(room.id);
                setCopyTip("房间 ID 已复制");
                setTimeout(() => setCopyTip(null), 2000);
              }}
            >
              复制房间ID
            </Button>
            {copyTip && (
              <Typography variant="caption" color="success.main">
                {copyTip}
              </Typography>
            )}
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <IconButton
            size="small"
            onClick={() => toggleReviewMode(roomId, !isReviewMode)}
            color={isReviewMode ? "primary" : "inherit"}
            title="复盘模式"
          >
            <PreviewIcon fontSize="small" />
          </IconButton>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setApiDialogOpen(true)}
            sx={{ borderRadius: 2 }}
          >
            API地址
          </Button>
          {room.type === "local" && (
            <IconButton
              size="small"
              onClick={() => toggleScoreVisibility(roomId)}
              title={room.forceShowScores ? "隐藏分数" : "显示分数"}
            >
              {room.forceShowScores ? (
                <VisibilityIcon fontSize="small" />
              ) : (
                <VisibilityOffIcon fontSize="small" />
              )}
            </IconButton>
          )}
          <Button
            variant="outlined"
            size="small"
            onClick={handleOpenSummary}
            sx={{ borderRadius: 2 }}
          >
            下一局
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={handleExport}
            sx={{ borderRadius: 2 }}
          >
            导出
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => fileInputRef.current?.click()}
            sx={{ borderRadius: 2 }}
          >
            导入
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<UndoIcon />}
            onClick={() => undoEvent(roomId)}
            disabled={room.events.length === 0}
            sx={{ borderRadius: 2 }}
          >
            撤销
          </Button>
          <IconButton
            size="small"
            onClick={() => setMode(mode === "host" ? "online" : "host")}
          >
            <SettingsIcon
              fontSize="small"
              color={mode === "online" ? "primary" : "inherit"}
            />
          </IconButton>
        </Box>
      </Box>

      {/* 紧凑型分数看板 */}
      <Paper
        sx={{ p: 1.5, mb: 2, bgcolor: "background.default" }}
        elevation={0}
        variant="outlined"
      >
        <Grid container spacing={1}>
          {room.players.map((player) => {
            const isDealer = room.dealerId === player.id;
            const isFinished = (room.finishedPlayerIds || []).includes(
              player.id
            );
            return (
              <Grid size={{ xs: 3 }} key={player.id}>
                <Box
                  sx={{
                    textAlign: "center",
                    position: "relative",
                    p: 0.5,
                    borderRadius: 1,
                    bgcolor: isFinished
                      ? "action.disabledBackground"
                      : "transparent",
                    border: isDealer ? "1px solid" : "none",
                    borderColor: "primary.main",
                  }}
                  onClick={() => setDealer(roomId, player.id)}
                >
                  {isDealer && (
                    <Chip
                      label="庄"
                      size="small"
                      color="primary"
                      sx={{
                        position: "absolute",
                        top: -8,
                        left: "50%",
                        transform: "translateX(-50%)",
                        height: 16,
                        fontSize: "0.65rem",
                        "& .MuiChip-label": { px: 0.5 },
                      }}
                    />
                  )}
                  <Typography
                    variant="caption"
                    color={isFinished ? "text.disabled" : "text.secondary"}
                    display="block"
                    noWrap
                    sx={{
                      textDecoration: isFinished ? "line-through" : "none",
                    }}
                  >
                    {player.name}
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    fontWeight="bold"
                    color={
                      isFinished
                        ? "text.disabled"
                        : scores[player.id] >= 0
                        ? "success.main"
                        : "error.main"
                    }
                  >
                    {shouldShowScores ? scores[player.id] || 0 : "***"}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Paper>

      {/* 复盘模式内容 */}
      {isReviewMode ? (
        <Box sx={{ mb: 3 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6" fontWeight="bold">
              对局复盘
            </Typography>
            <Button
              size="small"
              onClick={() => toggleReviewMode(roomId, false)}
              variant="outlined"
            >
              退出复盘
            </Button>
          </Box>
          {Object.keys(groupedEvents)
            .sort((a, b) => Number(b) - Number(a))
            .map((roundStr) => {
              const roundNum = Number(roundStr);
              const roundEvents = groupedEvents[roundNum];
              const roundScores = getRoomScores(roomId, roundNum);

              return (
                <Paper key={roundNum} sx={{ p: 2, mb: 2 }} variant="outlined">
                  <Typography
                    variant="subtitle1"
                    fontWeight="bold"
                    gutterBottom
                    color="primary"
                  >
                    第 {roundNum} 局
                  </Typography>
                  <Grid container spacing={1} sx={{ mb: 2 }}>
                    {room.players.map((p) => (
                      <Grid size={{ xs: 3 }} key={p.id}>
                        <Box sx={{ textAlign: "center" }}>
                          <Typography variant="caption" display="block" noWrap>
                            {p.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            fontWeight="bold"
                            color={
                              (roundScores[p.id] || 0) >= 0
                                ? "success.main"
                                : "error.main"
                            }
                          >
                            {(roundScores[p.id] || 0) > 0 ? "+" : ""}
                            {roundScores[p.id] || 0}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                  <Divider sx={{ my: 1 }} />
                  <Box>
                    {roundEvents.map((e) => (
                      <Box
                        key={e.id}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          py: 0.5,
                        }}
                      >
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {new Date(e.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            | {e.description} (
                            {room.players.find((p) => p.id === e.winnerId)?.name})
                          </Typography>
                          {(e.tiles?.length ?? 0) > 0 && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              牌型：{e.tiles?.join(" ")}
                            </Typography>
                          )}
                        </Box>
                        <Typography variant="caption" fontWeight="bold">
                          {e.score * (e.loserIds?.length ?? 0) > 0 ? "+" : ""}
                          {e.score * (e.loserIds?.length ?? 0)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Paper>
              );
            })}
        </Box>
      ) : (
        <>
          {/* 一级菜单操作区 */}
          <Box sx={{ mb: 3, display: "flex", gap: 1 }}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<SportsScoreIcon />}
              onClick={() => handleOpenDialog("hu")}
              disabled={
                room.players.every((p) =>
                  (room.finishedPlayerIds || []).includes(p.id)
                ) ||
                (room.type === "online" && !!myPlayerId && isSelfFinished)
              }
              sx={{
                py: 1.5,
                borderRadius: 2,
                bgcolor: "success.main",
                "&:hover": { bgcolor: "success.dark" },
              }}
            >
              点炮
            </Button>
            <Button
              variant="contained"
              fullWidth
              startIcon={<AddCircleIcon />}
              onClick={() => handleOpenDialog("zimo")}
              disabled={
                room.players.every((p) =>
                  (room.finishedPlayerIds || []).includes(p.id)
                ) ||
                (room.type === "online" && !!myPlayerId && isSelfFinished)
              }
              sx={{ py: 1.5, borderRadius: 2, bgcolor: "primary.main" }}
            >
              自摸
            </Button>
            <Button
              variant="contained"
              fullWidth
              startIcon={<GavelIcon />}
              onClick={() => handleOpenDialog("gang")}
              disabled={
                room.players.every((p) =>
                  (room.finishedPlayerIds || []).includes(p.id)
                ) ||
                (room.type === "online" && !!myPlayerId && isSelfFinished)
              }
              sx={{ py: 1.5, borderRadius: 2, bgcolor: "secondary.main" }}
            >
              杠牌
            </Button>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              align="center"
              display="block"
            >
              * 提示：未听退杠请在下方“最近流水”中找到对应杠牌记录进行操作
            </Typography>
          </Box>

          {/* 历史记录：按局分组，非当前局金额可见 */}
          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", mb: 2, gap: 1 }}>
              <HistoryIcon color="action" fontSize="small" />
              <Typography variant="subtitle1" fontWeight="bold">
                最近流水
              </Typography>
            </Box>
            <TableContainer sx={{ maxHeight: 300 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: "0.75rem" }}>局/时间</TableCell>
                    <TableCell sx={{ fontSize: "0.75rem" }}>描述</TableCell>
                    <TableCell sx={{ fontSize: "0.75rem" }}>流水</TableCell>
                    <TableCell align="right" sx={{ fontSize: "0.75rem" }}>
                      金额
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Object.entries(
                    [...room.events]
                      .reverse()
                      .slice(0, 20)
                      .reduce<Record<number, typeof room.events>>((acc, e) => {
                        const r = e.round || room.currentRound;
                        if (!acc[r]) acc[r] = [];
                        acc[r].push(e);
                        return acc;
                      }, {})
                  )
                    .sort((a, b) => Number(b[0]) - Number(a[0]))
                    .map(([roundKey, evts]) => (
                      <React.Fragment key={roundKey}>
                        <TableRow>
                          <TableCell colSpan={4} sx={{ background: "rgba(0,0,0,0.03)" }}>
                            <Typography variant="caption" fontWeight="bold">
                              第 {roundKey} 局
                            </Typography>
                          </TableCell>
                        </TableRow>
                        {evts.map((event) => {
                          const showAmount =
                            event.round !== room.currentRound
                              ? true
                              : shouldShowScores;
                          const amount = event.score * (event.loserIds?.length ?? 0);
                          const winnerName =
                            room.players.find((p) => p.id === event.winnerId)?.name ||
                            "未知";
                          const loserNames = (event.loserIds || [])
                            .map((id) => room.players.find((p) => p.id === id)?.name)
                            .filter(Boolean)
                            .join(", ");
                          const showTiles =
                            (event.round !== room.currentRound || shouldShowScores) &&
                            (event.tiles?.length ?? 0) > 0;
                          return (
                            <TableRow key={event.id}>
                              <TableCell sx={{ fontSize: "0.75rem", py: 1 }}>
                                <Typography variant="caption" display="block">
                                  {new Date(event.timestamp).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </Typography>
                              </TableCell>
                              <TableCell sx={{ fontSize: "0.75rem", py: 1 }}>
                                <Typography
                                  variant="caption"
                                  sx={{ fontWeight: "bold", display: "block" }}
                                >
                                  {event.type === "hu"
                                    ? "点炮"
                                    : event.type === "zimo"
                                    ? "自摸"
                                    : event.type === "gang"
                                    ? "刮风下雨"
                                    : "其他"}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {event.description}
                                </Typography>
                                {showTiles && (
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    牌型：{event.tiles?.join(" ")}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ fontSize: "0.75rem", py: 1 }}>
                                <Box
                                  sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 0.5,
                                  }}
                                >
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 0.5,
                                    }}
                                  >
                                    <Typography variant="caption" color="success.main">
                                      {winnerName}
                                    </Typography>
                                    <Typography variant="caption">←</Typography>
                                    <Typography variant="caption" color="error.main">
                                      {loserNames}
                                    </Typography>
                                  </Box>
                                  {event.type === "gang" && (
                                    <Button
                                      size="small"
                                      variant="text"
                                      color="warning"
                                      sx={{
                                        fontSize: "0.65rem",
                                        py: 0,
                                        minHeight: 0,
                                        width: "fit-content",
                                      }}
                                      onClick={() => handleRefundKong(event.id)}
                                    >
                                      未听退杠
                                    </Button>
                                  )}
                                </Box>
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: "bold" }}>
                                {showAmount ? (amount > 0 ? "+" : "") + amount : "***"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  {room.events.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        align="center"
                        sx={{ py: 3, color: "text.secondary" }}
                      >
                        暂无流水记录
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {/* 记账对话框 */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="md"
        scroll="body"
      >
        <DialogTitle sx={{ pb: 1 }}>
          {eventType === "hu"
            ? "点炮记账"
            : eventType === "zimo"
            ? "自摸记账"
            : eventType === "gang"
            ? "杠牌记账"
            : "未听退杠"}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            {/* 左侧：选择人员和设置 */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                {eventType === "gang" && (
                  <Box>
                    <Typography
                      variant="caption"
                      gutterBottom
                      color="text.secondary"
                    >
                      杠牌类型
                    </Typography>
                    <ToggleButtonGroup
                      color="secondary"
                      value={gangType}
                      exclusive
                      onChange={(_e, val) => val && setGangType(val)}
                      fullWidth
                      size="small"
                    >
                      <ToggleButton value="guafeng">刮风 (点杠)</ToggleButton>
                      <ToggleButton value="xiayu">下雨 (暗/弯杠)</ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                )}

                <FormControl fullWidth size="small">
                  <InputLabel>
                    {eventType === "weiting"
                      ? "退款者 (未听牌者)"
                      : "赢家 (得分者)"}
                  </InputLabel>
                  <Select
                    value={winnerId}
                    label={
                      eventType === "weiting"
                        ? "退款者 (未听牌者)"
                        : "赢家 (得分者)"
                    }
                    onChange={(e) => setWinnerId(e.target.value)}
                    disabled={room.type === "online"}
                  >
                    {room.players
                      .filter(
                        (p) =>
                          eventType === "weiting" ||
                          !(room.finishedPlayerIds || []).includes(p.id)
                      )
                      .map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          {p.name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>

                {(eventType === "hu" ||
                  (eventType === "gang" && gangType === "guafeng") ||
                  eventType === "weiting") && (
                  <FormControl fullWidth size="small">
                    <InputLabel>
                      {eventType === "hu"
                        ? "输家 (点炮者)"
                        : eventType === "weiting"
                        ? "收款者 (被退杠者)"
                        : "输家 (被杠者)"}
                    </InputLabel>
                    <Select
                      value={loserId}
                      label={
                        eventType === "hu"
                          ? "输家 (点炮者)"
                          : eventType === "weiting"
                          ? "收款者 (被退杠者)"
                          : "输家 (被杠者)"
                      }
                      onChange={(e) => setLoserId(e.target.value)}
                    >
                      {room.players
                        .filter(
                          (p) =>
                            p.id !== winnerId &&
                            (eventType === "weiting" ||
                              !(room.finishedPlayerIds || []).includes(p.id))
                        )
                        .map((p) => (
                          <MenuItem key={p.id} value={p.id}>
                            {p.name}
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>
                )}

                {(eventType === "hu" || eventType === "zimo") && (
                  <Box>
                    <Typography
                      variant="caption"
                      gutterBottom
                      color="text.secondary"
                    >
                      手动微调番数 (或在右侧选牌)
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <ToggleButtonGroup
                        size="small"
                        value={fanCount}
                        exclusive
                        onChange={(_e, val) => val !== null && setFanCount(val)}
                        disabled={selectedTiles.length > 0}
                        sx={{ flexWrap: "wrap" }}
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map((f) => (
                          <ToggleButton key={f} value={f} sx={{ px: 1.5 }}>
                            {f}番
                          </ToggleButton>
                        ))}
                      </ToggleButtonGroup>
                      <Typography variant="h6" color="primary">
                        x{Math.pow(2, fanCount)}
                      </Typography>
                    </Box>
                    <TextField
                      label="胡牌牌型（可手动输入，优先于右侧选择）"
                      fullWidth
                      multiline
                      size="small"
                      value={selectedTiles.join(" ")}
                      onChange={(e) => {
                        const tiles = e.target.value
                          .split(" ")
                          .map((t) => t.trim())
                          .filter(Boolean);
                        setSelectedTiles(tiles);
                        setFanCount(recalcFan(tiles, eventType));
                      }}
                      placeholder="例如：1m 1m 1m 2m 3m ..."
                      sx={{ mt: 1 }}
                    />
                  </Box>
                )}

                {eventType === "weiting" ? (
                  <TextField
                    label="退还金额"
                    type="number"
                    size="small"
                    value={baseScore}
                    onChange={(e) => setBaseScore(Number(e.target.value))}
                    fullWidth
                  />
                ) : (
                  <TextField
                    label="底分倍数"
                    type="number"
                    size="small"
                    value={baseScore}
                    onChange={(e) => setBaseScore(Number(e.target.value))}
                    fullWidth
                  />
                )}
              </Box>
            </Grid>

            {/* 右侧：胡牌选牌区域 */}
            {(eventType === "hu" || eventType === "zimo") && (
              <Grid size={{ xs: 12, md: 7 }}>
                <Paper sx={{ p: 1.5, bgcolor: "grey.50" }} variant="outlined">
                  <TileSelector
                    onTileSelect={(tile) =>
                      setSelectedTiles((prev) => {
                        const next = [...prev, tile].sort();
                        setFanCount(recalcFan(next, eventType));
                        return next;
                      })
                    }
                    selectedCount={selectedTiles.length}
                  />
                  <HandDisplay
                    tiles={selectedTiles}
                    onRemove={(idx) =>
                      setSelectedTiles((prev) => {
                        const next = prev.filter((_, i) => i !== idx);
                        setFanCount(recalcFan(next, eventType));
                        return next;
                      })
                    }
                    onUndo={() =>
                      setSelectedTiles((prev) => {
                        const next = prev.slice(0, -1);
                        setFanCount(recalcFan(next, eventType));
                        return next;
                      })
                    }
                    onClear={() => {
                      setSelectedTiles([]);
                      setFanCount(recalcFan([], eventType));
                    }}
                    title="胡牌牌型"
                  />

                  <Box sx={{ mt: 2 }}>
                    <ScoreDetails
                      result={analysisResult}
                      tilesCount={selectedTiles.length}
                      compact
                    />
                  </Box>
                </Paper>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)}>取消</Button>
          <Button
            onClick={handleAddEvent}
            variant="contained"
            disabled={
              !winnerId ||
              ((eventType === "hu" ||
                (eventType === "gang" && gangType === "guafeng") ||
                eventType === "weiting") &&
                !loserId)
            }
          >
            确认落账
          </Button>
        </DialogActions>
      </Dialog>

      {/* 认领身份对话框 */}
      <Dialog
        open={room.type === "online" && !myPlayerId}
        disableEscapeKeyDown
      >
        <DialogTitle>认领您的位置</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            这是一个在线房间，请选择您在房间中的位置以同步操作。
          </Typography>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
            {room.players.map((p) => (
              <Button
                key={p.id}
                variant="outlined"
                fullWidth
                disabled={!!p.userId && p.userId !== me?.id}
                onClick={() => handleClaim(p.id)}
                sx={{ justifyContent: "space-between" }}
              >
                {p.name}
                {p.userId &&
                  (p.userId === me?.id ? "(当前身份)" : "(已被认领)")}
              </Button>
            ))}
          </Box>
        </DialogContent>
      </Dialog>

      {/* API 地址设置 */}
      <Dialog open={apiDialogOpen} onClose={() => setApiDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>API 地址</DialogTitle>
        <DialogContent>
          <TextField
            label="API Base URL"
            fullWidth
            value={apiBase}
            onChange={(e) => setApiBase(e.target.value)}
            placeholder="例如：http://localhost:3000"
          />
          <Typography variant="caption" color="text.secondary">
            持久化存储于 localStorage，重启生效。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApiDialogOpen(false)}>关闭</Button>
        </DialogActions>
      </Dialog>

      {/* 本局总结对话框 */}
      <Dialog open={summaryOpen} fullWidth maxWidth="xs">
        <DialogTitle sx={{ textAlign: "center", fontWeight: "bold" }}>
          第 {room.currentRound} 局 结果总结
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom color="text.secondary">
              本局得分变化：
            </Typography>
            <Grid container spacing={1}>
              {room.players.map((p) => (
                <Grid size={{ xs: 6 }} key={p.id}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1,
                      textAlign: "center",
                      bgcolor: "background.default",
                    }}
                  >
                    <Typography variant="caption" display="block">
                      {p.name}
                    </Typography>
                    <Typography
                      variant="h6"
                      fontWeight="bold"
                      color={
                        (currentRoundScores[p.id] || 0) >= 0
                          ? "success.main"
                          : "error.main"
                      }
                    >
                      {(currentRoundScores[p.id] || 0) > 0 ? "+" : ""}
                      {currentRoundScores[p.id] || 0}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>

          <Typography variant="subtitle2" gutterBottom color="text.secondary">
            本局关键流水：
          </Typography>
          <Box sx={{ maxHeight: 200, overflow: "auto" }}>
            {currentRoundEvents.length === 0 ? (
              <Typography
                variant="body2"
                color="text.disabled"
                align="center"
                sx={{ py: 2 }}
              >
                暂无流水记录
              </Typography>
            ) : (
              currentRoundEvents.map((e) => (
                <Box
                  key={e.id}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 0.5,
                    borderBottom: "1px solid #eee",
                  }}
                >
                  <Box>
                    <Typography variant="caption" display="block">
                      {e.description} (
                      {room.players.find((p) => p.id === e.winnerId)?.name})
                    </Typography>
                    {(e.tiles?.length ?? 0) > 0 && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        牌型：{e.tiles?.join(" ")}
                      </Typography>
                    )}
                  </Box>
                  <Typography variant="caption" fontWeight="bold">
                    {e.score * (e.loserIds?.length ?? 0) > 0 ? "+" : ""}
                    {e.score * (e.loserIds?.length ?? 0)}
                  </Typography>
                </Box>
              ))
            )}
          </Box>

          <Alert severity="warning" sx={{ mt: 3 }}>
            确认后将开启下一局，本局状态（庄家、和牌状态）将重置。
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => cancelSummary(roomId)}>返回修改</Button>
          <Button
            onClick={handleConfirmNextRound}
            variant="contained"
            autoFocus
          >
            确认总结并进入下一局
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
