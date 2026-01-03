import { createFileRoute } from "@tanstack/react-router";
import { Typography, Box } from "@mui/material";
import { Grid } from "@mui/material";
import React, { useMemo } from "react";
import { SichuanRules } from "../rules/sichuan";

import { TileSelector } from "../components/TileSelector";
import { HandDisplay } from "../components/HandDisplay";
import { ScoreDetails } from "../components/ScoreDetails";

export const Route = createFileRoute("/calc")({
  component: Calc,
});

function Calc() {
  const [selectedTiles, setSelectedTiles] = React.useState<string[]>([]);

  const addTile = (tile: string) => {
    if (selectedTiles.length >= 14) return;
    setSelectedTiles((prev) => [...prev, tile].sort());
  };

  const removeTile = (index: number) => {
    setSelectedTiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clearTiles = () => {
    setSelectedTiles([]);
  };

  const undoLast = () => {
    setSelectedTiles((prev) => prev.slice(0, -1));
  };

  const result = useMemo(() => {
    if (selectedTiles.length === 0) return null;
    return SichuanRules.analyzeHand(selectedTiles);
  }, [selectedTiles]);

  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        🧮 牌型计算器
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        点击下方牌面添加至手牌，自动识别番型与分数。
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <TileSelector
            onTileSelect={addTile}
            selectedCount={selectedTiles.length}
          />
          <HandDisplay
            tiles={selectedTiles}
            onRemove={removeTile}
            onUndo={undoLast}
            onClear={clearTiles}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          {selectedTiles.length > 0 ? (
            <ScoreDetails result={result} tilesCount={selectedTiles.length} />
          ) : (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 300,
                border: "2px dashed #ccc",
                borderRadius: 3,
              }}
            >
              <Typography color="text.secondary">选择牌面后自动计算</Typography>
            </Box>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
