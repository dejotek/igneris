import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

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
  });

  const errors = validateSync(environment, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const properties = errors.map((error) => error.property);

    throw new Error(
      `Invalid environment configuration: ${properties.join(', ')}`,
    );
  }

  return environment;
}
