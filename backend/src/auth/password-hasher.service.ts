import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { APP_CONFIG, AppConfig } from '../config/app-config';

@Injectable()
export class PasswordHasher {
  /** Compared against when an email is unknown, so login takes the same time either way. */
  private dummyHash: string | null = null;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.config.bcryptRounds);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async verifyAgainstDummy(password: string): Promise<false> {
    if (this.dummyHash === null) {
      this.dummyHash = await bcrypt.hash('readlexia-dummy-password', this.config.bcryptRounds);
    }
    await bcrypt.compare(password, this.dummyHash);
    return false;
  }
}
