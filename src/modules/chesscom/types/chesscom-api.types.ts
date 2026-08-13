export type GameResult = 'win' | 'loss' | 'draw';

export interface RatingEntry {
  rating: number;
  date: number;
  rd?: number;
}

export interface BestRatingEntry {
  rating: number;
  date: number;
  game?: string;
}

export interface RecordEntry {
  win: number;
  loss: number;
  draw: number;
}

export interface TimeClassStats {
  last: RatingEntry;
  best: BestRatingEntry;
  record: RecordEntry;
}

export interface TacticsStats {
  highest: { rating: number; date: number };
  lowest: { rating: number; date: number };
}

export interface StatsResponse {
  chess_rapid?: TimeClassStats;
  chess_blitz?: TimeClassStats;
  chess_bullet?: TimeClassStats;
  tactics?: TacticsStats;
  fide?: number;
}

export interface PlayerSide {
  rating: number;
  result: string;
  '@id': string;
  username: string;
  uuid: string;
}

export interface ChessComGame {
  url: string;
  pgn: string;
  time_control: string;
  end_time: number;
  start_time?: number;
  rated: boolean;
  accuracies?: { white?: number; black?: number };
  tcn?: string;
  uuid: string;
  initial_setup?: string;
  fen?: string;
  time_class: string;
  rules?: string;
  white: PlayerSide;
  black: PlayerSide;
  eco?: string;
}

export interface ArchiveListResponse {
  archives: string[];
}

export interface MonthArchiveResponse {
  games: ChessComGame[];
}
