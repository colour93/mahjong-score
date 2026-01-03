import React from 'react';
import { Box, Tooltip } from '@mui/material';

export type TileSuit = 'm' | 'p' | 's' | 'z';

interface MahjongTileProps {
  tile: string; // e.g., '1m', '2p', 'dong'
  size?: number;
  onClick?: () => void;
  active?: boolean;
}

const TILE_NAME_MAP: Record<string, string> = {
  '1m': '一万', '2m': '二万', '3m': '三万', '4m': '四万', '5m': '五万', '6m': '六万', '7m': '七万', '8m': '八万', '9m': '九万',
  '1p': '一筒', '2p': '二筒', '3p': '三筒', '4p': '四筒', '5p': '五筒', '6p': '六筒', '7p': '七筒', '8p': '八筒', '9p': '九筒',
  '1s': '一条', '2s': '二条', '3s': '三条', '4s': '四条', '5s': '五条', '6s': '六条', '7s': '七条', '8s': '八条', '9s': '九条',
  '1z': '东风', '2z': '南风', '3z': '西风', '4z': '北风', '5z': '红中', '6z': '发财', '7z': '白板',
  'dong': '东风', 'nan': '南风', 'xi': '西风', 'bei': '北风', 'zhong': '红中', 'fa': '发财', 'bai': '白板'
};

export const MahjongTile: React.FC<MahjongTileProps> = ({ tile, size = 40, onClick, active }) => {
  // 根据传入的 tile 字符串拼接正确的资源路径
  // 注意：assets/mahjong 下的文件名可能是 1m.svg, dong.svg 等
  const getImageUrl = (name: string) => {
    return new URL(`../assets/mahjong/${name}.svg`, import.meta.url).href;
  };

  const tileName = TILE_NAME_MAP[tile] || tile;

  return (
    <Tooltip title={tileName} arrow>
      <Box
        component="img"
        src={getImageUrl(tile)}
        alt={tileName}
        sx={{
          width: size,
          height: size * 1.35, // 麻将牌通常是长方形
          cursor: onClick ? 'pointer' : 'default',
          transition: 'transform 0.1s, box-shadow 0.1s',
          borderRadius: 1,
          border: active ? '2px solid #2e7d32' : '1px solid #ccc',
          padding: '2px',
          bgcolor: 'white',
          '&:hover': onClick
            ? {
                transform: 'translateY(-4px)',
                boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
              }
            : {},
          ...(active && {
            boxShadow: '0 0 8px rgba(46, 125, 50, 0.5)',
            transform: 'translateY(-2px)',
          })
        }}
        onClick={onClick}
      />
    </Tooltip>
  );
};

