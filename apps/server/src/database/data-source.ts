import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import { DataSource } from 'typeorm';
import { validateEnvironment } from '../config/env.validation.js';
import { createDatabaseOptions } from './database.options.js';

const envFile = resolve(process.cwd(), '.env');

if (existsSync(envFile)) {
  loadEnvFile(envFile);
}

const environment = validateEnvironment(process.env);

export default new DataSource(
  createDatabaseOptions(environment),
);
