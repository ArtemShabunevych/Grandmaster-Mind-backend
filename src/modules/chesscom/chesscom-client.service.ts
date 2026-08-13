import {
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { CACHE_TTL_MS, USERNAME_PATTERN } from './constants';
import type {
  ArchiveListResponse,
  MonthArchiveResponse,
  StatsResponse,
} from './types/chesscom-api.types';

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

@Injectable()
export class ChesscomClientService {
  private readonly logger = new Logger(ChesscomClientService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    @Optional() private readonly ttlMs: number = CACHE_TTL_MS,
  ) {
    this.baseUrl = process.env.CHESSCOM_BASE_URL ?? 'https://api.chess.com/pub';
  }

  async getStats(username: string): Promise<StatsResponse> {
    return this.get<StatsResponse>(`/player/${username}/stats`);
  }

  async getArchives(username: string): Promise<ArchiveListResponse> {
    return this.get<ArchiveListResponse>(`/player/${username}/games/archives`);
  }

  async getMonthGames(monthUrl: string): Promise<MonthArchiveResponse> {
    return this.get<MonthArchiveResponse>(monthUrl);
  }

  validateUsername(username: string): boolean {
    return USERNAME_PATTERN.test(username);
  }

  private async get<T>(path: string): Promise<T> {
    const url = path.startsWith('http') ? path : `${this.baseUrl}${path}`;
    const cacheKey = url;

    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }

    try {
      const response = await firstValueFrom(
        this.httpService.get<T>(url, {
          headers: {
            'User-Agent':
              process.env.CHESSCOM_USER_AGENT ??
              'GrandmasterMind/0.1.0 (chess improvement backend)',
          },
        }),
      );

      this.cache.set(cacheKey, {
        data: response.data,
        expiresAt: Date.now() + this.ttlMs,
      });

      return response.data;
    } catch (error) {
      this.handleRequestError(error, url);
    }
  }

  private handleRequestError(error: unknown, url: string): never {
    if (error instanceof AxiosError) {
      const status = error.response?.status;
      this.logger.warn(
        `Chess.com request to ${url} failed with status ${status}: ${error.message}`,
      );

      if (status === 404) {
        throw new NotFoundException('Player not found on Chess.com');
      }
      if (status === 429) {
        throw new HttpException('Chess.com rate limit exceeded', 429);
      }
      throw new ServiceUnavailableException('Chess.com API is unavailable');
    }
    throw error;
  }
}
