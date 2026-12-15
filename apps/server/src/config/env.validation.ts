import { isValidEmail } from '@igneris/shared';
import { plainToInstance } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

const MIN_SECRET_BYTES = 32;

function parseOptionalBoolean(value: unknown, defaultValue: boolean): unknown {
  if (value === undefined || value === '') {
    return defaultValue;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    if (normalized === 'true') {
      return true;
    }

    if (normalized === 'false') {
      return false;
    }
  }

  return value;
}

function parseOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  return value.length > 0 ? value : undefined;
}

export class EnvironmentVariables {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV!: 'development' | 'test' | 'production';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  @Matches(/\S/)
  DATABASE_HOST!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  DATABASE_PORT!: number;

  @IsString()
  @Matches(/\S/)
  DATABASE_NAME!: string;

  @IsString()
  @Matches(/\S/)
  DATABASE_USER!: string;

  @IsString()
  @Matches(/\S/)
  DATABASE_PASSWORD!: string;

  @IsString()
  @Matches(/\S/)
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @Matches(/\S/)
  VERIFICATION_CODE_HMAC_SECRET!: string;

  @IsString()
  @Matches(/\S/)
  SMTP_HOST!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT!: number;

  @IsBoolean()
  SMTP_SECURE!: boolean;

  @IsBoolean()
  SMTP_REQUIRE_TLS!: boolean;

  @IsOptional()
  @IsString()
  @Matches(/\S/)
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  @Matches(/\S/)
  SMTP_PASSWORD?: string;

  @IsString()
  @Matches(/\S/)
  SMTP_FROM!: string;
}

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const environment = plainToInstance(EnvironmentVariables, {
    NODE_ENV: config.NODE_ENV ?? 'development',
    PORT: Number(config.PORT ?? 3000),
    DATABASE_HOST: config.DATABASE_HOST,
    DATABASE_PORT: Number(config.DATABASE_PORT ?? 5432),
    DATABASE_NAME: config.DATABASE_NAME,
    DATABASE_USER: config.DATABASE_USER,
    DATABASE_PASSWORD: config.DATABASE_PASSWORD,
    JWT_ACCESS_SECRET: config.JWT_ACCESS_SECRET,
    VERIFICATION_CODE_HMAC_SECRET: config.VERIFICATION_CODE_HMAC_SECRET,
    SMTP_HOST: config.SMTP_HOST,
    SMTP_PORT: Number(config.SMTP_PORT ?? 1025),
    SMTP_SECURE: parseOptionalBoolean(config.SMTP_SECURE, false),
    SMTP_REQUIRE_TLS: parseOptionalBoolean(config.SMTP_REQUIRE_TLS, false),
    SMTP_USER: parseOptionalString(config.SMTP_USER),
    SMTP_PASSWORD: parseOptionalString(config.SMTP_PASSWORD),
    SMTP_FROM: config.SMTP_FROM,
  });

  const errors = validateSync(environment, {
    skipMissingProperties: false,
  });

  const invalidProperties = new Set(errors.map((error) => error.property));

  if (
    typeof environment.JWT_ACCESS_SECRET === 'string' &&
    Buffer.byteLength(environment.JWT_ACCESS_SECRET, 'utf8') < MIN_SECRET_BYTES
  ) {
    invalidProperties.add('JWT_ACCESS_SECRET');
  }

  if (
    typeof environment.VERIFICATION_CODE_HMAC_SECRET === 'string' &&
    Buffer.byteLength(environment.VERIFICATION_CODE_HMAC_SECRET, 'utf8') <
      MIN_SECRET_BYTES
  ) {
    invalidProperties.add('VERIFICATION_CODE_HMAC_SECRET');
  }

  if (
    typeof environment.JWT_ACCESS_SECRET === 'string' &&
    typeof environment.VERIFICATION_CODE_HMAC_SECRET === 'string' &&
    environment.JWT_ACCESS_SECRET === environment.VERIFICATION_CODE_HMAC_SECRET
  ) {
    invalidProperties.add('JWT_ACCESS_SECRET');
  }

  if (
    typeof environment.SMTP_FROM === 'string' &&
    !isValidEmail(environment.SMTP_FROM)
  ) {
    invalidProperties.add('SMTP_FROM');
  }

  const hasSmtpUser = environment.SMTP_USER !== undefined;
  const hasSmtpPassword = environment.SMTP_PASSWORD !== undefined;

  if (hasSmtpUser !== hasSmtpPassword) {
    invalidProperties.add(hasSmtpUser ? 'SMTP_PASSWORD' : 'SMTP_USER');
  }

  if (invalidProperties.size > 0) {
    throw new Error(
      `Invalid environment configuration: ${Array.from(invalidProperties).join(', ')}`,
    );
  }

  return environment;
}
