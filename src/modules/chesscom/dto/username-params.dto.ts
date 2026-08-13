import { Matches } from 'class-validator';
import { USERNAME_PATTERN } from '../constants';

export class UsernameParamsDto {
  @Matches(USERNAME_PATTERN, {
    message:
      'username must be 3-25 characters (letters, digits, underscore, hyphen)',
  })
  username!: string;
}
