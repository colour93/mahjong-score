import React from "react";
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  CssBaseline,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Snackbar,
  Alert,
} from "@mui/material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import HomeIcon from "@mui/icons-material/Home";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CalculateIcon from "@mui/icons-material/Calculate";
import MeetingRoomIcon from "@mui/icons-material/MeetingRoom";
import { useRoomStore } from "../state/useRoomStore";
import { useNotificationStore } from "../state/useNotificationStore";

const theme = createTheme({
  palette: {
    primary: {
      main: "#2e7d32", // 麻将绿
    },
    secondary: {
      main: "#f50057",
    },
    background: {
      default: "#f5f5f5",
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
});

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const [value, setValue] = React.useState(location.pathname);
  const { me, setMe } = useRoomStore();
  const { open, message, severity, close } = useNotificationStore();

  React.useEffect(() => {
    setValue(location.pathname);
  }, [location.pathname]);

  // 初始加载时尝试 re-auth，确保后端 session 有效
  React.useEffect(() => {
    if (me?.name) {
      setMe(me.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          pb: { xs: 7, md: 0 },
        }}
      >
        <AppBar position="sticky" elevation={1}>
          <Toolbar>
            <Typography
              variant="h6"
              component="div"
              sx={{ flexGrow: 1, fontWeight: "bold" }}
            >
              🀄 麻将计分
            </Typography>
            <Box sx={{ display: { xs: "none", md: "flex" }, gap: 1 }}>
              <Button
                color="inherit"
                component={Link}
                to="/"
                activeProps={{ style: { background: "rgba(255,255,255,0.1)" } }}
              >
                首页
              </Button>
              <Button
                color="inherit"
                component={Link}
                to="/rules"
                activeProps={{ style: { background: "rgba(255,255,255,0.1)" } }}
              >
                图鉴
              </Button>
              <Button
                color="inherit"
                component={Link}
                to="/calc"
                activeProps={{ style: { background: "rgba(255,255,255,0.1)" } }}
              >
                计算
              </Button>
              <Button
                color="inherit"
                component={Link}
                to="/rooms"
                activeProps={{ style: { background: "rgba(255,255,255,0.1)" } }}
              >
                房间
              </Button>
            </Box>
          </Toolbar>
        </AppBar>

        <Container component="main" sx={{ mt: 3, mb: 3, flex: 1 }}>
          <Outlet />
        </Container>

        {/* 移动端底部导航 */}
        <Box sx={{ display: { xs: "block", md: "none" } }}>
          <Paper
            sx={{ position: "fixed", bottom: 0, left: 0, right: 0 }}
            elevation={3}
          >
            <BottomNavigation
              showLabels
              value={value}
              onChange={(_event, newValue) => {
                setValue(newValue);
              }}
            >
              <BottomNavigationAction
                label="首页"
                value="/"
                icon={<HomeIcon />}
                component={Link}
                to="/"
              />
              <BottomNavigationAction
                label="图鉴"
                value="/rules"
                icon={<MenuBookIcon />}
                component={Link}
                to="/rules"
              />
              <BottomNavigationAction
                label="计算"
                value="/calc"
                icon={<CalculateIcon />}
                component={Link}
                to="/calc"
              />
              <BottomNavigationAction
                label="房间"
                value="/rooms"
                icon={<MeetingRoomIcon />}
                component={Link}
                to="/rooms"
              />
            </BottomNavigation>
          </Paper>
        </Box>

        {/* 桌面端页脚 */}
        <Box
          component="footer"
          sx={{
            py: 3,
            px: 2,
            mt: "auto",
            backgroundColor: "#e0e0e0",
            display: { xs: "none", md: "block" },
          }}
        >
          <Container maxWidth="sm">
            <Typography variant="body2" color="text.secondary" align="center">
              麻将计分器 -{" "}
              <a
                href="https://github.com/colour93/mahjong-score"
                target="_blank"
                rel="noopener noreferrer"
              >
                colour93/mahjong-score
              </a>
            </Typography>
          </Container>
        </Box>
      </Box>

      <Snackbar
        open={open}
        autoHideDuration={4000}
        onClose={close}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert onClose={close} severity={severity} sx={{ width: "100%" }}>
          {message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};
