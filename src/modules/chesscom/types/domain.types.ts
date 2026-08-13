import type {
  BestRatingEntry,
  GameResult,
  RatingEntry,
  RecordEntry,
} from './chesscom-api.types';
import type { SupportedTimeClass } from '../constants';

export interface TimeClassStatsDto {
  last: RatingEntry;
  best: BestRatingEntry | null;
  record: RecordEntry;
}

export interface PlayerStatsDto {
  username: string;
  fide: number | null;
  tactics: {
    highest: { rating: number; date: number };
    lowest: { rating: number; date: number };
  } | null;
  timeClasses: {
    rapid?: TimeClassStatsDto;
    blitz?: TimeClassStatsDto;
    bullet?: TimeClassStatsDto;
  };
}

export interface RecentGameDto {
  url: string;
  endTime: number;
  timeClass: string;
  timeControl: string;
  color: 'white' | 'black';
  result: GameResult;
  rating: number;
  opponent: {
    username: string;
    rating: number;
  };
  accuracy: number | null;
  opening: {
    eco: string | null;
    name: string | null;
  };
}

export interface RatingHistoryPoint {
  gameIndex: number;
  rating: number;
}

export interface RecentGamesDto {
  username: string;
  timeClass: SupportedTimeClass | 'all';
  summary: {
    totalGames: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number;
    ratingStart: number | null;
    ratingEnd: number | null;
    ratingChange: number | null;
    lastPlayedAt: number | null;
    byTimeClass: Record<
      string,
      { games: number; wins: number; losses: number; draws: number }
    >;
  };
  games: RecentGameDto[];
  ratingHistory: RatingHistoryPoint[];
}
