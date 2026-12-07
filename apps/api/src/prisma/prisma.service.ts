import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { getPrisma, PrismaClient } from '@bohra-sphere/database';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private _client?: PrismaClient;
  private isConnected = false;

  get connected(): boolean {
    return this.isConnected;
  }

  get client(): PrismaClient {
    if (!this._client) {
      this._client = getPrisma();
    }
    return this._client;
  }

  async onModuleInit() {
    if (!process.env.DATABASE_URL) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('DATABASE_URL environment variable is required in production.');
      }
      this.logger.warn(
        'DATABASE_URL not set — skipping PostgreSQL connection on startup. Copy .env.example to .env when ready.',
      );
      return;
    }

    try {
      await this.client.$connect();
      this.isConnected = true;
      this.logger.log('Connected to PostgreSQL database.');
    } catch (error) {
      if (process.env.NODE_ENV === 'production') {
        throw error;
      }
      this.logger.warn(
        `Could not connect to PostgreSQL (${(error as Error).message}). Running in offline/mock mode until database is available.`,
      );
    }
  }

  async onModuleDestroy() {
    if (this._client && this.isConnected) {
      await this._client.$disconnect();
    }
  }
}
