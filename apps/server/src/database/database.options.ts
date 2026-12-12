import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import type { EnvironmentVariables } from '../config/env.validation.js';

type DatabaseEnvironment = Pick<
  EnvironmentVariables,
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_USER'
  | 'DATABASE_PASSWORD'
>;

export function createDatabaseOptions(
  environment: DatabaseEnvironment,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: environment.DATABASE_HOST,
    port: environment.DATABASE_PORT,
    database: environment.DATABASE_NAME,
    username: environment.DATABASE_USER,
    password: environment.DATABASE_PASSWORD,

    entities: [],
    migrations: [
      join(import.meta.dirname, 'migrations', '*.js').replaceAll('\\', '/'),
    ],

    migrationsTableName: 'migrations',

    synchronize: false,
    migrationsRun: false,
    logging: ['error'],
  };
}
