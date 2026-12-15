import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { RefreshToken } from '../modules/auth/entities/refresh-token.entity.js';
import { Session } from '../modules/auth/entities/session.entity.js';
import { VerificationCode } from '../modules/auth/entities/verification-code.entity.js';
import { Department } from '../modules/departments/entities/department.entity.js';
import { User } from '../modules/users/entities/user.entity.js';
import { SafeDatabaseLogger } from './safe-database.logger.js';

export const DATABASE_ENTITIES = [
  Department,
  User,
  Session,
  RefreshToken,
  VerificationCode,
] as const;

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

    entities: [...DATABASE_ENTITIES],
    migrations: [
      join(import.meta.dirname, 'migrations', '*.js').replaceAll('\\', '/'),
    ],

    migrationsTableName: 'migrations',

    synchronize: false,
    migrationsRun: false,
    logging: ['error'],
    logger: new SafeDatabaseLogger(),
  };
}
