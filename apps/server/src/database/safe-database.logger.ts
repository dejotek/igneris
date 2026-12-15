import { Logger as NestLogger } from '@nestjs/common';
import type { Logger as TypeOrmLogger } from 'typeorm';

interface PostgresErrorMetadata {
  code?: unknown;
  constraint?: unknown;
}

function formatDatabaseErrorMetadata(error: string | Error): string {
  if (typeof error === 'string') {
    return 'Database query failed';
  }

  const pgError = error as Error & PostgresErrorMetadata;
  const metadata: string[] = [];

  if (typeof pgError.code === 'string' && pgError.code.length > 0) {
    metadata.push(`code=${pgError.code}`);
  }

  if (typeof pgError.constraint === 'string' && pgError.constraint.length > 0) {
    metadata.push(`constraint=${pgError.constraint}`);
  }

  if (metadata.length === 0) {
    return 'Database query failed';
  }

  return `Database query failed (${metadata.join(', ')})`;
}

export class SafeDatabaseLogger implements TypeOrmLogger {
  private readonly logger = new NestLogger('TypeORM');

  logQuery(): void {}

  logQueryError(error: string | Error): void {
    this.logger.error(formatDatabaseErrorMetadata(error));
  }

  logQuerySlow(): void {}

  logSchemaBuild(): void {}

  logMigration(): void {}

  log(): void {}
}
