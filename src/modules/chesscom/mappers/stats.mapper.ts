import type { StatsResponse } from '../types/chesscom-api.types';
import type { PlayerStatsDto } from '../types/domain.types';

export function mapStats(
  username: string,
  stats: StatsResponse,
): PlayerStatsDto {
  return {
    username,
    fide: stats.fide ?? null,
    tactics: stats.tactics
      ? {
          highest: stats.tactics.highest,
          lowest: stats.tactics.lowest,
        }
      : null,
    timeClasses: {
      rapid: stats.chess_rapid
        ? {
            last: stats.chess_rapid.last,
            best: stats.chess_rapid.best ?? null,
            record: stats.chess_rapid.record,
          }
        : undefined,
      blitz: stats.chess_blitz
        ? {
            last: stats.chess_blitz.last,
            best: stats.chess_blitz.best ?? null,
            record: stats.chess_blitz.record,
          }
        : undefined,
      bullet: stats.chess_bullet
        ? {
            last: stats.chess_bullet.last,
            best: stats.chess_bullet.best ?? null,
            record: stats.chess_bullet.record,
          }
        : undefined,
    },
  };
}
