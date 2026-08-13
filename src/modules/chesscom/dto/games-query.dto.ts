import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { DEFAULT_LIMIT, MAX_LIMIT, SUPPORTED_TIME_CLASSES } from '../constants';

export class GamesQueryDto {
  @IsOptional()
  @IsIn([...SUPPORTED_TIME_CLASSES], {
    message: 'timeClass must be one of: rapid, blitz, bullet',
  })
  timeClass?: (typeof SUPPORTED_TIME_CLASSES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be at least 1' })
  @Max(MAX_LIMIT, { message: `limit must be at most ${MAX_LIMIT}` })
  limit?: number = DEFAULT_LIMIT;
}
