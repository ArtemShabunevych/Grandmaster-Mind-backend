import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ChesscomClientService } from './chesscom-client.service';
import { ChesscomService } from './chesscom.service';
import type { ChessComGame, StatsResponse } from './types/chesscom-api.types';

function makeGame(overrides: Partial<ChessComGame>): ChessComGame {
  return {
    url: 'https://www.chess.com/game/live/1',
    pgn: '[ECO "B01"]\n[ECOUrl "https://www.chess.com/openings/Scandinavian-Defense"]\n\n1. e4 d5',
    time_control: '600',
    end_time: 1_700_000_000,
    rated: true,
    uuid: 'game-1',
    time_class: 'rapid',
    rules: 'chess',
    white: {
      rating: 1200,
      result: 'win',
      '@id': 'https://api.chess.com/pub/player/testuser',
      username: 'testuser',
      uuid: 'w',
    },
    black: {
      rating: 1100,
      result: 'lose',
      '@id': 'https://api.chess.com/pub/player/opponent',
      username: 'opponent',
      uuid: 'b',
    },
    ...overrides,
  };
}

describe('ChesscomService', () => {
  let service: ChesscomService;
  const client = {
    validateUsername: jest.fn(),
    getStats: jest.fn(),
    getArchives: jest.fn(),
    getMonthGames: jest.fn(),
  } as unknown as jest.Mocked<ChesscomClientService>;

  beforeEach(async () => {
    jest.resetAllMocks();
    client.validateUsername.mockReturnValue(true);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChesscomService,
        { provide: ChesscomClientService, useValue: client },
      ],
    }).compile();

    service = module.get(ChesscomService);
  });

  describe('getPlayerStats', () => {
    it('maps stats response into a normalized DTO', async () => {
      const stats: StatsResponse = {
        chess_rapid: {
          last: { rating: 1450, date: 1_700_000_000, rd: 60 },
          best: {
            rating: 1500,
            date: 1_690_000_000,
            game: 'https://www.chess.com/game/live/1',
          },
          record: { win: 50, loss: 20, draw: 5 },
        },
        fide: 1600,
        tactics: {
          highest: { rating: 1800, date: 1_680_000_000 },
          lowest: { rating: 1200, date: 1_670_000_000 },
        },
      };
      client.getStats.mockResolvedValue(stats);

      const result = await service.getPlayerStats('testuser');

      expect(result.username).toBe('testuser');
      expect(result.fide).toBe(1600);
      expect(result.timeClasses.rapid?.last.rating).toBe(1450);
      expect(result.timeClasses.rapid?.record).toEqual({
        win: 50,
        loss: 20,
        draw: 5,
      });
      expect(result.timeClasses.blitz).toBeUndefined();
    });

    it('rejects an invalid username', async () => {
      client.validateUsername.mockReturnValue(false);
      await expect(service.getPlayerStats('x')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('getRecentGames', () => {
    const rapidWins = [1400, 1410, 1425].map((rating, i) =>
      makeGame({
        url: `https://www.chess.com/game/live/rapid-${i}`,
        uuid: `rapid-${i}`,
        end_time: 1_700_000_000 + i * 1000,
        time_class: 'rapid',
        white: {
          rating,
          result: 'win',
          '@id': 'https://api.chess.com/pub/player/testuser',
          username: 'testuser',
          uuid: `w${i}`,
        },
      }),
    );
    const blitzGames = [
      makeGame({
        url: 'https://www.chess.com/game/live/blitz-0',
        uuid: 'blitz-0',
        end_time: 1_700_000_010,
        time_class: 'blitz',
        white: {
          rating: 1200,
          result: 'win',
          '@id': 'https://api.chess.com/pub/player/opponent',
          username: 'opponent',
          uuid: 'w0',
        },
        black: {
          rating: 1300,
          result: 'stalemate',
          '@id': 'https://api.chess.com/pub/player/testuser',
          username: 'testuser',
          uuid: 'b0',
        },
      }),
    ];
    const dailyGame = makeGame({
      url: 'https://www.chess.com/game/daily/0',
      uuid: 'daily-0',
      end_time: 1_700_000_020,
      time_class: 'daily',
    });

    beforeEach(() => {
      client.getArchives.mockResolvedValue({
        archives: [
          'https://api.chess.com/pub/player/testuser/games/2026/06',
          'https://api.chess.com/pub/player/testuser/games/2026/07',
        ],
      });
      client.getMonthGames.mockImplementation(async (url) => ({
        games: url.endsWith('/2026/07')
          ? [...rapidWins, ...blitzGames, dailyGame]
          : [],
      }));
    });

    it('returns only rapid games sorted ascending with correct summary', async () => {
      const result = await service.getRecentGames('testuser', {
        timeClass: 'rapid',
        limit: 10,
      });

      expect(result.timeClass).toBe('rapid');
      expect(result.games).toHaveLength(3);
      expect(result.games.map((g) => g.rating)).toEqual([1400, 1410, 1425]);
      expect(result.summary).toEqual({
        totalGames: 3,
        wins: 3,
        losses: 0,
        draws: 0,
        winRate: 1,
        ratingStart: 1400,
        ratingEnd: 1425,
        ratingChange: 25,
        lastPlayedAt: 1_700_002_000,
        byTimeClass: {
          rapid: { games: 3, wins: 3, losses: 0, draws: 0 },
        },
      });
      expect(result.ratingHistory).toEqual([
        { gameIndex: 0, rating: 1400 },
        { gameIndex: 1, rating: 1410 },
        { gameIndex: 2, rating: 1425 },
      ]);
    });

    it('combines rapid and blitz when no timeClass is given', async () => {
      const result = await service.getRecentGames('testuser', { limit: 10 });

      expect(result.timeClass).toBe('all');
      expect(result.games).toHaveLength(4);
      expect(result.summary.wins).toBe(3);
      expect(result.summary.draws).toBe(1);
      expect(result.summary.byTimeClass).toEqual({
        rapid: { games: 3, wins: 3, losses: 0, draws: 0 },
        blitz: { games: 1, wins: 0, losses: 0, draws: 1 },
      });
    });

    it('applies the limit by keeping the most recent games', async () => {
      const result = await service.getRecentGames('testuser', {
        timeClass: 'rapid',
        limit: 2,
      });
      expect(result.games).toHaveLength(2);
      expect(result.games.map((g) => g.rating)).toEqual([1410, 1425]);
    });

    it('rejects an invalid timeClass', async () => {
      await expect(
        service.getRecentGames('testuser', {
          timeClass: 'invalid',
          limit: 10,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
