import { DRAW_RESULTS, LOSS_RESULTS } from '../constants';
import type { ChessComGame, GameResult } from '../types/chesscom-api.types';
import type { RecentGameDto } from '../types/domain.types';

interface PgnHeaders {
  eco?: string;
  ecoUrl?: string;
}

export function mapGame(game: ChessComGame, username: string): RecentGameDto {
  const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
  const player = isWhite ? game.white : game.black;
  const opponent = isWhite ? game.black : game.white;
  const accuracy = isWhite ? game.accuracies?.white : game.accuracies?.black;
  const opening = parseOpening(game.pgn);

  return {
    url: game.url,
    endTime: game.end_time,
    timeClass: game.time_class,
    timeControl: game.time_control,
    color: isWhite ? 'white' : 'black',
    result: mapResult(player.result),
    rating: player.rating,
    opponent: {
      username: opponent.username,
      rating: opponent.rating,
    },
    accuracy: typeof accuracy === 'number' ? accuracy : null,
    opening,
  };
}

export function mapResult(rawResult: string): GameResult {
  if (rawResult === 'win') {
    return 'win';
  }
  if (DRAW_RESULTS.has(rawResult)) {
    return 'draw';
  }
  if (LOSS_RESULTS.has(rawResult) || !rawResult) {
    return 'loss';
  }
  return 'loss';
}

export function parseOpening(pgn: string): {
  eco: string | null;
  name: string | null;
} {
  const headers = extractPgnHeaders(pgn);
  if (!headers.eco && !headers.ecoUrl) {
    return { eco: null, name: null };
  }
  return {
    eco: headers.eco ?? null,
    name: headers.ecoUrl ? openingNameFromUrl(headers.ecoUrl) : null,
  };
}

function extractPgnHeaders(pgn: string): PgnHeaders {
  const headers: PgnHeaders = {};
  const regex = /\[(\w+)\s+"([^"]*)"\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pgn)) !== null) {
    const key = match[1];
    const value = match[2];
    if (key === 'ECO') {
      headers.eco = value;
    } else if (key === 'ECOUrl') {
      headers.ecoUrl = value;
    }
  }
  return headers;
}

function openingNameFromUrl(ecoUrl: string): string {
  const segment = ecoUrl.split('/').pop() ?? '';
  return segment.replace(/-/g, ' ');
}
