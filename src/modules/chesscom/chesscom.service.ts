import { BadRequestException, Injectable } from '@nestjs/common';
import { ChesscomClientService } from './chesscom-client.service';
import {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_MONTHS_TO_FETCH,
  RECENT_GAME_TIME_CLASSES,
  SUPPORTED_TIME_CLASSES,
} from './constants';
import { mapGame } from './mappers/games.mapper';
import { mapStats } from './mappers/stats.mapper';
import type { ChessComGame } from './types/chesscom-api.types';
import type {
  PlayerStatsDto,
  RatingHistoryPoint,
  RecentGameDto,
  RecentGamesDto,
} from './types/domain.types';

export interface RecentGamesOptions {
  timeClass?: string;
  limit?: number;
}

@Injectable()
export class ChesscomService {
  constructor(private readonly client: ChesscomClientService) {}

  async getPlayerStats(username: string): Promise<PlayerStatsDto> {
    this.assertValidUsername(username);
    const stats = await this.client.getStats(username);
    return mapStats(username, stats);
  }

  async getRecentGames(
    username: string,
    options: RecentGamesOptions = {},
  ): Promise<RecentGamesDto> {
    this.assertValidUsername(username);

    const timeClass = this.resolveTimeClass(options.timeClass);
    const limit = this.resolveLimit(options.limit);

    const archives = await this.client.getArchives(username);
    const months = archives.archives.slice(-MAX_MONTHS_TO_FETCH);

    const matchingGames: ChessComGame[] = [];
    for (let i = months.length - 1; i >= 0; i--) {
      const month = await this.client.getMonthGames(months[i]);
      matchingGames.push(
        ...month.games.filter((game) =>
          this.isRelevantGame(game, username, timeClass),
        ),
      );
      if (matchingGames.length >= limit) {
        break;
      }
    }

    const filtered = matchingGames
      .sort((a, b) => a.end_time - b.end_time)
      .slice(-limit);

    const games = filtered.map((game) => mapGame(game, username));

    return {
      username,
      timeClass,
      summary: this.buildSummary(games),
      games,
      ratingHistory: buildRatingHistory(games),
    };
  }

  private assertValidUsername(username: string): void {
    if (!this.client.validateUsername(username)) {
      throw new BadRequestException(
        `Invalid username "${username}". Use 3-25 characters (letters, digits, underscore, hyphen).`,
      );
    }
  }

  private resolveTimeClass(timeClass?: string): RecentGamesDto['timeClass'] {
    if (timeClass === undefined || timeClass === '') {
      return 'all';
    }
    if (!(SUPPORTED_TIME_CLASSES as readonly string[]).includes(timeClass)) {
      throw new BadRequestException(
        `timeClass must be one of: ${SUPPORTED_TIME_CLASSES.join(', ')}`,
      );
    }
    return timeClass as RecentGamesDto['timeClass'];
  }

  private resolveLimit(limit?: number): number {
    if (limit === undefined) {
      return DEFAULT_LIMIT;
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      throw new BadRequestException(
        `limit must be an integer between 1 and ${MAX_LIMIT}`,
      );
    }
    return limit;
  }

  private isRelevantGame(
    game: ChessComGame,
    username: string,
    timeClass: RecentGamesDto['timeClass'],
  ): boolean {
    if (!game.rated) {
      return false;
    }
    if (game.rules !== undefined && game.rules !== 'chess') {
      return false;
    }

    const allowedClasses =
      timeClass === 'all' ? RECENT_GAME_TIME_CLASSES : [timeClass];
    if (!(allowedClasses as string[]).includes(game.time_class)) {
      return false;
    }

    const isPlayer = ['white', 'black'].some(
      (color) =>
        game[color as 'white' | 'black'].username.toLowerCase() ===
        username.toLowerCase(),
    );
    return isPlayer;
  }

  private buildSummary(games: RecentGameDto[]): RecentGamesDto['summary'] {
    const wins = games.filter((g) => g.result === 'win').length;
    const losses = games.filter((g) => g.result === 'loss').length;
    const draws = games.filter((g) => g.result === 'draw').length;
    const total = games.length;

    const firstRating = games[0]?.rating ?? null;
    const lastRating = games[games.length - 1]?.rating ?? null;

    const byTimeClass: RecentGamesDto['summary']['byTimeClass'] = {};
    for (const game of games) {
      const entry = (byTimeClass[game.timeClass] ??= {
        games: 0,
        wins: 0,
        losses: 0,
        draws: 0,
      });
      entry.games += 1;
      if (game.result === 'win') entry.wins += 1;
      else if (game.result === 'loss') entry.losses += 1;
      else entry.draws += 1;
    }

    return {
      totalGames: total,
      wins,
      losses,
      draws,
      winRate: total > 0 ? wins / total : 0,
      ratingStart: firstRating,
      ratingEnd: lastRating,
      ratingChange:
        firstRating !== null && lastRating !== null
          ? lastRating - firstRating
          : null,
      lastPlayedAt: games[games.length - 1]?.endTime ?? null,
      byTimeClass,
    };
  }
}

function buildRatingHistory(games: RecentGameDto[]): RatingHistoryPoint[] {
  return games.map((game, index) => ({
    gameIndex: index,
    rating: game.rating,
  }));
}
