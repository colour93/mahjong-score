import { createFileRoute } from "@tanstack/react-router";
import {
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
} from "@mui/material";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <Box sx={{ py: { xs: 2, md: 4 } }}>
      <Typography variant="h3" component="h1" gutterBottom fontWeight="bold" color="primary">
        🀄 麻将计分器
      </Typography>
      
      <Typography variant="h6" color="text.secondary">
        一个简单易用的四川麻将计分与规则查阅工具。
      </Typography>

      <Card sx={{ mb: 4, bgcolor: '#f5f5f5' }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
            项目简介
          </Typography>
          <Typography variant="body1" color="text.secondary">
            本工具旨在帮助麻将爱好者快速计算番型和分数，并提供详细的规则说明。支持移动端访问，数据保存于浏览器本地，安全隐私。
          </Typography>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" color="text.disabled" gutterBottom>
                开源仓库
              </Typography>
              <Typography variant="h6" component="div">
                GitHub Repository
              </Typography>
              <Box sx={{ mt: 1 }}>
                <a 
                  href="https://github.com/colour93/mahjong-score" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#2e7d32', textDecoration: 'none', fontWeight: 'bold' }}
                >
                  colour93/mahjong-score
                </a>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" color="text.disabled" gutterBottom>
                素材参考
              </Typography>
              <Typography variant="h6" component="div">
                Mahjong Graphic
              </Typography>
              <Box sx={{ mt: 1 }}>
                <a 
                  href="https://github.com/lietxia/mahjong_graphic" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#2e7d32', textDecoration: 'none', fontWeight: 'bold' }}
                >
                  lietxia/mahjong_graphic
                </a>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
