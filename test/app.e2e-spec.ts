import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import nock from 'nock';
import { AppModule } from '../src/app.module';

const BASE = 'https://api.chess.com/pub';

describe('ChesscomController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.CHESSCOM_BASE_URL = BASE;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    nock.cleanAll();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  describe('GET /api/player/:username/stats', () => {
    it('returns normalized stats for a known player', async () => {
      nock(BASE)
        .get('/player/erik/stats')
        .reply(200, {
          chess_rapid: {
            last: { rating: 1450, date: 1_700_000_000, rd: 60 },
            best: {
              rating: 1500,
              date: 1_690_000_000,
              game: 'https://www.chess.com/game/live/1',
            },
            record: { win: 50, loss: 20, draw: 5 },
          },
          chess_blitz: {
            last: { rating: 1300, date: 1_699_000_000, rd: 80 },
            best: { rating: 1350, date: 1_680_000_000 },
            record: { win: 10, loss: 5, draw: 1 },
          },
          fide: 1600,
        });

      const response = await request(app.getHttpServer())
        .get('/api/player/erik/stats')
        .expect(200);

      expect(response.body.username).toBe('erik');
      expect(response.body.fide).toBe(1600);
      expect(response.body.timeClasses.rapid.last.rating).toBe(1450);
      expect(response.body.timeClasses.rapid.record.win).toBe(50);
      expect(response.body.timeClasses.bullet).toBeUndefined();
    });

    it('returns 404 for an unknown player', async () => {
      nock(BASE)
        .get('/player/ghost/stats')
        .reply(404, { code: 0, message: 'Player not found' });

      await request(app.getHttpServer())
        .get('/api/player/ghost/stats')
        .expect(404);
    });

    it('returns 400 for an invalid username', async () => {
      await request(app.getHttpServer()).get('/api/player/x/stats').expect(400);
    });
  });

  describe('GET /api/player/:username/games', () => {
    const rapidGames = [1450, 1460, 1470].map((rating, i) => ({
      url: `https://www.chess.com/game/live/rapid-${i}`,
      pgn: '[ECO "B01"]\n[ECOUrl "https://www.chess.com/openings/Scandinavian-Defense-Mieses-Kotrc"]\n\n1. e4 d5',
      time_control: '600',
      end_time: 1_700_000_000 + i * 1000,
      rated: true,
      uuid: `rapid-${i}`,
      time_class: 'rapid',
      rules: 'chess',
      white: {
        rating,
        result: 'win',
        '@id': `${BASE}/player/erik`,
        username: 'erik',
        uuid: `w${i}`,
      },
      black: {
        rating: rating - 100,
        result: 'lose',
        '@id': `${BASE}/player/opponent`,
        username: 'opponent',
        uuid: `b${i}`,
      },
    }));

    beforeEach(() => {
      nock(BASE)
        .get('/player/erik/games/archives')
        .reply(200, {
          archives: [
            `${BASE}/player/erik/games/2026/06`,
            `${BASE}/player/erik/games/2026/07`,
          ],
        });
    });

    it('returns the most recent rapid games with a summary', async () => {
      nock(BASE)
        .get('/player/erik/games/2026/07')
        .reply(200, { games: rapidGames });
      nock(BASE).get('/player/erik/games/2026/06').reply(200, { games: [] });

      const response = await request(app.getHttpServer())
        .get('/api/player/erik/games?timeClass=rapid&limit=3')
        .expect(200);

      expect(response.body.timeClass).toBe('rapid');
      expect(response.body.games).toHaveLength(3);
      expect(response.body.summary.wins).toBe(3);
      expect(response.body.summary.ratingChange).toBe(20);
      expect(response.body.games[0].opening).toEqual({
        eco: 'B01',
        name: 'Scandinavian Defense Mieses Kotrc',
      });
      expect(response.body.ratingHistory).toEqual([
        { gameIndex: 0, rating: 1450 },
        { gameIndex: 1, rating: 1460 },
        { gameIndex: 2, rating: 1470 },
      ]);
    });

    it('returns 404 when the player does not exist', async () => {
      nock(BASE).get('/player/ghost/games/archives').reply(404, {
        code: 0,
        message: 'Player not found',
      });

      await request(app.getHttpServer())
        .get('/api/player/ghost/games')
        .expect(404);
    });

    it('returns 400 for an invalid timeClass', async () => {
      await request(app.getHttpServer())
        .get('/api/player/erik/games?timeClass=bogus')
        .expect(400);
    });
  });
});
