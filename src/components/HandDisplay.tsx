import React from 'react';
import { Box, Typography, Paper, IconButton } from '@mui/material';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import UndoIcon from '@mui/icons-material/Undo';
import { MahjongTile } from './MahjongTile';

interface HandDisplayProps {
  tiles: string[];
  onRemove: (index: number) => void;
  onUndo: () => void;
  onClear: () => void;
  maxCount?: number;
  title?: string;
}

export const HandDisplay: React.FC<HandDisplayProps> = ({
  tiles,
  onRemove,
  onUndo,
  onClear,
  maxCount = 14,
  title = "当前手牌"
}) => {
  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle2" fontWeight="bold">
          {title} ({tiles.length}/{maxCount})
        </Typography>
        <Box>
          <IconButton size="small" onClick={onUndo} disabled={tiles.length === 0} title="撤销">
            <UndoIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={onClear} disabled={tiles.length === 0} color="error" title="清空">
            <DeleteSweepIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      <Box sx={{
        minHeight: 60,
        p: 1,
        bgcolor: 'action.hover',
        borderRadius: 1,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 0.5,
        alignContent: 'flex-start'
      }}>
        {tiles.map((tile, idx) => (
          <MahjongTile
            key={`${tile}-${idx}`}
            tile={tile}
            size={32}
            onClick={() => onRemove(idx)}
          />
        ))}
        {tiles.length === 0 && (
          <Typography variant="body2" sx={{ m: 'auto', color: 'text.disabled' }}>
            尚未选择牌面
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

