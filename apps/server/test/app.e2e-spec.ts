import { Body, Controller, Get, Post } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsEmail } from 'class-validator';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/config/configure-app.js';

class TestDto {
  @IsEmail()
  email!: string;
}

@Controller('__test')
class TestController {
  @Post('validation')
  validate(@Body() body: TestDto) {
    return body;
  }

  @Get('failure')
  fail(): never {
    throw new Error('Sensitive internal information');
  }
}

describe('Application (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestController],
    }).compile();

    app = moduleRef.createNestApplication();

    configureApp(app, 'test');

    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('should return Hello World', async () => {
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');
  });

  it('should return a successful health response', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect('Content-Type', /application\/json/)
      .expect({
        status: 'ok',
      });
  });

  it('should return an RFC 9457 not found problem', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/nonexistent')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/)
      .expect({
        type: 'about:blank',
        title: 'Not Found',
        status: 404,
        code: 'NOT_FOUND',
        detail: 'Nie znaleziono zasobu.',
      });
  });

  it('should return an RFC 9457 validation problem', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/__test/validation')
      .send({
        email: 'invalid-email',
      })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/)
      .expect({
        type: 'urn:igneris:problem:validation-error',
        title: 'Błąd walidacji',
        status: 400,
        detail: 'Nieprawidłowe dane wejściowe.',
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          email: ['Nieprawidłowy adres e-mail.'],
        },
      });
  });

  it('should not expose internal exception details', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/__test/failure')
      .expect(500)
      .expect('Content-Type', /application\/problem\+json/)
      .expect({
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        code: 'INTERNAL_SERVER_ERROR',
        detail: 'Wystąpił wewnętrzny błąd serwera.',
      });
  });
});
