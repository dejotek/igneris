import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { HealthResponse } from '@igneris/contracts';
import { ApiException } from './common/exceptions/api.exception.js';

@Injectable()
export class AppService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async health(): Promise<HealthResponse> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'DATABASE_UNAVAILABLE',
        title: 'Baza danych niedostępna',
        detail: 'Baza danych jest chwilowo niedostępna.',
      });
    }

    return { status: 'ok' };
  }
}
