import React from "react";
import { Box, Typography, Paper } from "@mui/material";
import { MahjongTile } from "./MahjongTile";

const ALL_TILES = [
  ...["1m", "2m", "3m", "4m", "5m", "6m", "7m", "8m", "9m"],
  ...["1p", "2p", "3p", "4p", "5p", "6p", "7p", "8p", "9p"],
  ...["1s", "2s", "3s", "4s", "5s", "6s", "7s", "8s", "9s"],
];

interface TileSelectorProps {
  onTileSelect: (tile: string) => void;
  selectedCount: number;
  maxCount?: number;
}

export const TileSelector: React.FC<TileSelectorProps> = ({
  onTileSelect,
  selectedCount,
  maxCount = 14,
}) => {
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="subtitle2" gutterBottom color="text.secondary">
        选择牌面 ({selectedCount}/{maxCount})
      </Typography>

      <Typography
        variant="caption"
        sx={{ mt: 1, display: "block", color: "text.disabled" }}
      >
        万子
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1.5 }}>
        {ALL_TILES.slice(0, 9).map((tile) => (
          <MahjongTile
            key={tile}
            tile={tile}
            size={30}
            onClick={() => onTileSelect(tile)}
          />
        ))}
      </Box>

      <Typography
        variant="caption"
        sx={{ display: "block", color: "text.disabled" }}
      >
        筒子
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1.5 }}>
        {ALL_TILES.slice(9, 18).map((tile) => (
          <MahjongTile
            key={tile}
            tile={tile}
            size={30}
            onClick={() => onTileSelect(tile)}
          />
        ))}
      </Box>

      <Typography
        variant="caption"
        sx={{ display: "block", color: "text.disabled" }}
      >
        条子
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
        {ALL_TILES.slice(18, 27).map((tile) => (
          <MahjongTile
            key={tile}
            tile={tile}
            size={30}
            onClick={() => onTileSelect(tile)}
          />
        ))}
      </Box>
    </Paper>
  );
};
