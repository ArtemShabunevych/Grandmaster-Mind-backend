export const SUPPORTED_TIME_CLASSES = ['rapid', 'blitz', 'bullet'] as const;

export type SupportedTimeClass = (typeof SUPPORTED_TIME_CLASSES)[number];

export const RECENT_GAME_TIME_CLASSES: readonly SupportedTimeClass[] = [
  'rapid',
  'blitz',
];

export const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,25}$/;

export const DEFAULT_LIMIT = 30;

export const MAX_LIMIT = 100;

export const MAX_MONTHS_TO_FETCH = 12;

export const CACHE_TTL_MS = 60_000;

export const DRAW_RESULTS = new Set([
  'stalemate',
  'agreed',
  'repetition',
  'insufficient',
  '50move',
  'timevsinsufficient',
]);

export const LOSS_RESULTS = new Set([
  'lose',
  'checkmated',
  'resigned',
  'timeout',
  'abandoned',
  'bughousepartnerlose',
]);
