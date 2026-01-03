import React from 'react';
import { Box, Typography, Paper, Alert, Chip, Divider } from '@mui/material';
import type { ScoreResult } from '../types/mahjong';

interface ScoreDetailsProps {
  result: ScoreResult | null;
  tilesCount: number;
  compact?: boolean;
}

export const ScoreDetails: React.FC<ScoreDetailsProps> = ({ result, tilesCount, compact = false }) => {
  if (!result || tilesCount === 0) return null;

  const hasErrors = result.errors && result.errors.length > 0;

  return (
    <Paper
      sx={{
        p: compact ? 1.5 : 2,
        bgcolor: hasErrors ? '#fff3e0' : '#f1f8e9',
        borderRadius: 2,
        border: '1px solid',
        borderColor: hasErrors ? 'warning.light' : 'success.light',
      }}
    >
      <Typography
        variant={compact ? "subtitle2" : "h6"}
        align="center"
        gutterBottom
        color={hasErrors ? "warning.main" : "primary"}
        fontWeight="bold"
      >
        判定结果
      </Typography>

      {result.errors && result.errors.map((error, idx) => (
        <Alert key={idx} severity="error" sx={{ mb: 1, py: 0, px: 1, fontSize: '0.75rem' }}>
          {error}
        </Alert>
      ))}

      <Box sx={{ my: compact ? 1 : 2, textAlign: "center" }}>
        <Typography
          variant={compact ? "h4" : "h2"}
          component="div"
          sx={{ fontWeight: "bold" }}
        >
          {result.score}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          总番数：{result.totalFan} 番
        </Typography>
      </Box>

      {!compact && <Divider sx={{ my: 1.5 }} />}

      <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
        番型构成：
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1 }}>
        {result.details.map((d, i) => (
          <Chip
            key={i}
            label={`${d.name} (+${d.fan})`}
            color="success"
            variant="outlined"
            size="small"
            sx={{ bgcolor: "white", fontSize: '0.7rem' }}
          />
        ))}
        {result.details.length === 0 && (
          <Typography variant="caption" color="text.disabled">
            未成胡或无番名
          </Typography>
        )}
      </Box>

      {tilesCount < 14 && (
        <Alert severity="info" sx={{ mt: 1, py: 0, px: 1, fontSize: '0.7rem' }}>
          不足 14 张，结果仅供参考。
        </Alert>
      )}
    </Paper>
  );
};

