import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChesscomModule } from './modules/chesscom/chesscom.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ChesscomModule],
})
export class AppModule {}
