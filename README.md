# Grandmaster Mind — Backend

Backend API that helps chess players improve by analyzing their Chess.com data.
Currently provides normalized Chess.com player stats and recent-game history
(wins/losses/draws, rating progression) for rapid and blitz games.

## Tech stack

- [NestJS](https://nestjs.com/) + TypeScript
- `@nestjs/axios` HTTP client with in-memory caching (60s TTL)
- Validation via `class-validator`, e2e tests with `nock`

## Setup

```bash
npm install
cp .env.example .env   # adjust values if needed
```

## Running

```bash
npm run start:dev    # dev with watch
npm run build        # production build
npm run start:prod   # run production build
```

## Tests

```bash
npm test            # unit tests
npm run test:e2e    # e2e tests (Chess.com API is mocked with nock)
npm run lint
npm run typecheck
```

## API

All endpoints are prefixed with `/api`. The backend proxies the public
[Chess.com API](https://www.chess.com/news/view/published-data-api).

### `GET /api/player/:username/stats`

Normalized aggregate stats: current/best rating, win/loss/draw record per time
class (rapid, blitz, bullet), FIDE rating and tactics ratings when available.

```
GET /api/player/hikaru/stats
```

### `GET /api/player/:username/games`

Recent rated games (default: last 30). Returns a summary
(total/wins/losses/draws, win rate, rating start/end/change), the games
themselves (color, result, rating at game start, opponent, accuracy, opening),
and a `ratingHistory` array ready for a rating-progression chart.

Query parameters:

| Param       | Type            | Default | Description                                    |
| ----------- | --------------- | ------- | ---------------------------------------------- |
| `timeClass` | `rapid\|blitz\|bullet` | — | Filter to one time class. Omit to combine rapid + blitz. |
| `limit`     | `1..100`        | `30`    | Number of most recent games to return.         |

```
GET /api/player/hikaru/games?timeClass=rapid&limit=30
GET /api/player/hikaru/games            # rapid + blitz combined
```

### Errors

- `400` — invalid username or query params
- `404` — player not found on Chess.com
- `429` — Chess.com rate limit exceeded
- `503` — Chess.com API unavailable
