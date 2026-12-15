import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import type { DataSource } from 'typeorm';

export interface TestDatabaseEnvironment {
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_NAME: string;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
}

export function getTestDatabaseEnvironment(): TestDatabaseEnvironment {
  const testEnvFile = resolve(process.cwd(), '.env.test');

  if (existsSync(testEnvFile)) {
    loadEnvFile(testEnvFile);
  }

  const host = process.env.TEST_DATABASE_HOST?.trim();
  const rawPort = process.env.TEST_DATABASE_PORT?.trim();
  const databaseName = process.env.TEST_DATABASE_NAME?.trim();
  const username = process.env.TEST_DATABASE_USER?.trim();
  const password = process.env.TEST_DATABASE_PASSWORD?.trim();

  const missingVariables: string[] = [];

  if (!host) missingVariables.push('TEST_DATABASE_HOST');
  if (!rawPort) missingVariables.push('TEST_DATABASE_PORT');
  if (!databaseName) missingVariables.push('TEST_DATABASE_NAME');
  if (!username) missingVariables.push('TEST_DATABASE_USER');
  if (!password) missingVariables.push('TEST_DATABASE_PASSWORD');

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing explicit test database configuration: ${missingVariables.join(', ')}. Configure apps/server/.env.test (from .env.test.example) or set TEST_DATABASE_* environment variables.`,
    );
  }

  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      'Invalid TEST_DATABASE_PORT value. Expected an integer between 1 and 65535.',
    );
  }

  const resolvedHost = host as string;
  const resolvedDatabaseName = databaseName as string;
  const resolvedUsername = username as string;
  const resolvedPassword = password as string;

  const devDatabaseName = process.env.DATABASE_NAME?.trim();
  const devDatabaseUser = process.env.DATABASE_USER?.trim();

  if (!/_test$/i.test(resolvedDatabaseName)) {
    throw new Error(
      `Refusing to run destructive database tests against non-test database "${resolvedDatabaseName}". TEST_DATABASE_NAME must end with "_test".`,
    );
  }

  if (devDatabaseName && resolvedDatabaseName === devDatabaseName) {
    throw new Error(
      `Refusing to run destructive database tests against DATABASE_NAME "${devDatabaseName}". Use a dedicated test database.`,
    );
  }

  if (devDatabaseUser && resolvedUsername === devDatabaseUser) {
    throw new Error(
      `Refusing to run destructive database tests with DATABASE_USER "${devDatabaseUser}". Use a dedicated test database user.`,
    );
  }

  return {
    DATABASE_HOST: resolvedHost,
    DATABASE_PORT: port,
    DATABASE_NAME: resolvedDatabaseName,
    DATABASE_USER: resolvedUsername,
    DATABASE_PASSWORD: resolvedPassword,
  };
}

export async function assertConnectedToTestDatabase(
  dataSource: DataSource,
): Promise<void> {
  const [{ current_database: currentDb }] = (await dataSource.query(
    'SELECT current_database()',
  )) as [{ current_database: string }];

  if (!/_test$/i.test(currentDb)) {
    throw new Error(
      `Safety check failed: connected to "${currentDb}", expected a *_test database.`,
    );
  }
}
