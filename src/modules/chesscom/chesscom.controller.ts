import { Controller, Get, Param, Query } from '@nestjs/common';
import { ChesscomService } from './chesscom.service';
import { GamesQueryDto } from './dto/games-query.dto';
import { UsernameParamsDto } from './dto/username-params.dto';

@Controller('player')
export class ChesscomController {
  constructor(private readonly chesscomService: ChesscomService) {}

  @Get(':username/stats')
  getPlayerStats(@Param() params: UsernameParamsDto) {
    return this.chesscomService.getPlayerStats(params.username);
  }

  @Get(':username/games')
  getRecentGames(
    @Param() params: UsernameParamsDto,
    @Query() query: GamesQueryDto,
  ) {
    return this.chesscomService.getRecentGames(params.username, {
      timeClass: query.timeClass,
      limit: query.limit,
    });
  }
}
