import { createFileRoute } from "@tanstack/react-router";
import {
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
} from "@mui/material";
import { Grid } from "@mui/material";
import { SICHUAN_FAN_TYPES } from "../rules/sichuan";
import { MahjongTile } from "../components/MahjongTile";

export const Route = createFileRoute("/rules")({
  component: Rules,
});

const FAN_TYPES = Object.values(SICHUAN_FAN_TYPES).sort(
  (a, b) => a.fan - b.fan
);

function Rules() {
  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        🀄 四川麻将番型图鉴
      </Typography>

      <Typography variant="h6" gutterBottom color="primary">
        基础番型与示例
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {FAN_TYPES.map((type) => (
          <Grid size={{ xs: 12 }} key={type.name}>
            <Card variant="outlined">
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                      {type.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {type.description}
                    </Typography>
                  </Box>
                  <Chip label={`${type.fan} 番`} color="success" />
                </Box>

                {type.example && (
                  <Box
                    sx={{ mt: 2, p: 2, bgcolor: "#f9f9f9", borderRadius: 2 }}
                  >
                    <Typography
                      variant="caption"
                      display="block"
                      sx={{ mb: 1, color: "text.disabled" }}
                    >
                      牌型示例：
                    </Typography>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                      {type.example.map((tile, idx) => (
                        <MahjongTile key={idx} tile={tile} size={30} />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ mb: 3 }} />

      <Box
        sx={{
          mt: 4,
          p: 2,
          bgcolor: "#fffde7",
          borderRadius: 1,
          borderLeft: "4px solid #fbc02d",
        }}
      >
        <Typography variant="subtitle2" color="warning.dark">
          计分规则提示：
        </Typography>
        <Typography variant="caption" display="block">
          1. 分数计算公式： 分数 = 2 ^ 番数 (底分为1分时)。
        </Typography>
        <Typography variant="caption" display="block">
          2. 四川麻将通常有“封顶”限制（如4番或5番封顶）。
        </Typography>
      </Box>
    </Box>
  );
}
