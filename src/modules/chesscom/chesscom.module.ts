import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ChesscomClientService } from './chesscom-client.service';
import { ChesscomController } from './chesscom.controller';
import { ChesscomService } from './chesscom.service';

@Module({
  imports: [HttpModule.register({ timeout: 10_000, maxRedirects: 5 })],
  controllers: [ChesscomController],
  providers: [ChesscomClientService, ChesscomService],
  exports: [ChesscomService],
})
export class ChesscomModule {}
