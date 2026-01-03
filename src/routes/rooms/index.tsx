import { createFileRoute } from "@tanstack/react-router";
import {
  Typography,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { Grid } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useNavigate } from "@tanstack/react-router";
import React from "react";
import { useRoomStore } from "../../state/useRoomStore";
import { useNotificationStore } from "../../state/useNotificationStore";
import { Paper, Divider } from "@mui/material";

export const Route = createFileRoute("/rooms/")({
  component: Rooms,
});

function Rooms() {
  const { rooms, createRoom, deleteRoom, me, setMe } = useRoomStore();
  const { notify } = useNotificationStore();
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [joinId, setJoinId] = React.useState("");
  const [nameOpen, setNameOpen] = React.useState(false);
  const [tempName, setTempName] = React.useState("");
  const [roomName, setRoomName] = React.useState("");
  const [roomType, setRoomType] = React.useState<"local" | "online">("local");
  const [players, setPlayers] = React.useState([
    "玩家1",
    "玩家2",
    "玩家3",
    "玩家4",
  ]);

  React.useEffect(() => {
    if (!me) {
      setNameOpen(true);
    }
  }, [me]);

  const handleSetMe = async () => {
    if (tempName.trim()) {
      await setMe(tempName);
      setNameOpen(false);
    }
  };

  const handleCreate = async () => {
    if (roomName.trim()) {
      try {
        const id = await createRoom(roomName, players, roomType);
        setOpen(false);
        setRoomName("");
        navigate({ to: "/rooms/$roomId", params: { roomId: id } });
      } catch {
        notify("创建房间失败，请检查后端服务是否启动", "error");
      }
    }
  };

  const handleJoin = async () => {
    if (joinId.trim()) {
      try {
        await useRoomStore.getState().joinRoom(joinId);
        navigate({ to: "/rooms/$roomId", params: { roomId: joinId } });
        setJoinOpen(false);
      } catch {
        notify("加入房间失败，请检查 ID 是否正确或后端服务", "error");
      }
    }
  };

  const handlePlayerChange = (index: number, name: string) => {
    const newPlayers = [...players];
    newPlayers[index] = name;
    setPlayers(newPlayers);
  };

  return (
    <Box sx={{ py: 2 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h4" fontWeight="bold">
          计分房间
        </Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="outlined" onClick={() => setJoinOpen(true)}>
            加入房间
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpen(true)}
          >
            创建房间
          </Button>
        </Box>
      </Box>

      {me && (
        <Box sx={{ mb: 3, display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" color="text.secondary">
            当前身份：<strong>{me.name}</strong>
          </Typography>
          <Button size="small" onClick={() => setNameOpen(true)}>
            修改
          </Button>
        </Box>
      )}

      {rooms.length === 0 ? (
        <Paper
          sx={{
            py: 10,
            textAlign: "center",
            bgcolor: "transparent",
            border: "2px dashed #ccc",
          }}
          elevation={0}
        >
          <Typography color="text.secondary">
            暂无历史房间，点击上方按钮创建
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {rooms.map((room) => (
            <Grid size={{ xs: 12, sm: 6 }} key={room.id}>
              <Card variant="outlined">
                <CardContent>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <Typography variant="h6" gutterBottom>
                      {room.name}
                    </Typography>
                    <Chip
                      label={room.type === "online" ? "在线" : "离线"}
                      size="small"
                      variant="outlined"
                      color={room.type === "online" ? "primary" : "default"}
                    />
                  </Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    局数：{room.currentRound} | 玩家：
                    {room.players.map((p) => p.name).join(", ")}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ wordBreak: "break-all" }}
                  >
                    ID: {room.id}
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                    <Button
                      variant="contained"
                      fullWidth
                      startIcon={<PlayArrowIcon />}
                      onClick={() =>
                        navigate({
                          to: "/rooms/$roomId",
                          params: { roomId: room.id },
                        })
                      }
                    >
                      进入
                    </Button>
                        <IconButton
                          color="error"
                          onClick={async () => {
                            try {
                              await deleteRoom(room.id);
                            } catch (e) {
                              alert("删除房间失败，请检查后端服务或权限");
                            }
                          }}
                        >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* 设置姓名对话框 */}
      <Dialog open={nameOpen} disableEscapeKeyDown>
        <DialogTitle>设置您的玩家姓名</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              label="您的姓名"
              fullWidth
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder="输入姓名以加入房间"
              autoFocus
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleSetMe}
            variant="contained"
            disabled={!tempName.trim()}
          >
            确定
          </Button>
        </DialogActions>
      </Dialog>

      {/* 加入房间对话框 */}
      <Dialog open={joinOpen} onClose={() => setJoinOpen(false)}>
        <DialogTitle>加入现有房间</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              label="房间 ID"
              fullWidth
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="粘贴房间 UUID"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setJoinOpen(false)}>取消</Button>
          <Button
            onClick={handleJoin}
            variant="contained"
            disabled={!joinId.trim()}
          >
            加入
          </Button>
        </DialogActions>
      </Dialog>

      {/* 创建房间对话框 */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>创建新计分房</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="房间名称"
              fullWidth
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="例如：周五血战到底"
            />

            <Box>
              <Typography variant="caption" color="text.secondary" gutterBottom>
                房间模式
              </Typography>
              <ToggleButtonGroup
                value={roomType}
                exclusive
                onChange={(
                  _e: React.MouseEvent<HTMLElement>,
                  val: "local" | "online" | null
                ) => val && setRoomType(val)}
                fullWidth
                size="small"
                color="primary"
              >
                <ToggleButton value="local">离线 (房主记账)</ToggleButton>
                <ToggleButton value="online">在线 (多人加入)</ToggleButton>
              </ToggleButtonGroup>
              <Typography
                variant="caption"
                color="text.disabled"
                sx={{ mt: 0.5, display: "block" }}
              >
                {roomType === "local"
                  ? "所有操作由房主一人完成，数据保存在本地。"
                  : "参与者扫码/输入ID加入，支持多人实时操作。"}
              </Typography>
            </Box>

            <Divider sx={{ my: 1 }}>初始玩家列表</Divider>
            {players.map((p, i) => (
              <TextField
                key={i}
                label={`玩家 ${i + 1}`}
                fullWidth
                size="small"
                value={p}
                onChange={(e) => handlePlayerChange(i, e.target.value)}
              />
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>取消</Button>
          <Button
            onClick={handleCreate}
            variant="contained"
            disabled={!roomName.trim()}
          >
            创建
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
