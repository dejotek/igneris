import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { configureApp } from './config/configure-app.js';
import { configureSwagger } from './config/swagger.config.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const port = config.getOrThrow<number>('PORT');
  const environment = config.getOrThrow<string>('NODE_ENV');

  configureApp(app, environment);

  if (environment === 'development') {
    configureSwagger(app);
  }

  app.enableShutdownHooks();

  await app.listen(port, '0.0.0.0');
}

await bootstrap();
