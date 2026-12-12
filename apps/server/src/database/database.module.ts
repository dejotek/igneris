import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDatabaseOptions } from './database.options.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createDatabaseOptions({
          DATABASE_HOST:
            config.getOrThrow<string>('DATABASE_HOST'),
          DATABASE_PORT:
            config.getOrThrow<number>('DATABASE_PORT'),
          DATABASE_NAME:
            config.getOrThrow<string>('DATABASE_NAME'),
          DATABASE_USER:
            config.getOrThrow<string>('DATABASE_USER'),
          DATABASE_PASSWORD:
            config.getOrThrow<string>('DATABASE_PASSWORD'),
        }),
    }),
  ],
})
export class DatabaseModule {}