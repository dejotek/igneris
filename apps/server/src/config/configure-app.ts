import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { API_PREFIX } from '@igneris/shared';
import { HttpExceptionFilter } from '../common/filters/http-exception.filter.js';
import { createValidationException } from '../common/validation/validation-exception.factory.js';

export function configureApp(app: INestApplication, environment: string): void {
  app.setGlobalPrefix(API_PREFIX);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      validationError: {
        target: false,
        value: false,
      },
      exceptionFactory: createValidationException,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter(app.get(HttpAdapterHost)));

  if (environment === 'development') {
    app.enableCors({
      origin: ['http://localhost:8081', 'http://127.0.0.1:8081'],
      credentials: false,
    });
  }
}
