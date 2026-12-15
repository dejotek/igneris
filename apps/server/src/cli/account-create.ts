import 'reflect-metadata';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DepartmentsService } from '../modules/departments/departments.service.js';
import { UsersService } from '../modules/users/users.service.js';
import {
  CliCancelledError,
  runAccountCreateCli,
} from './account-create.runner.js';
import type { AccountCreateCliIo } from './account-create.runner.js';

async function askVisible(prompt: string): Promise<string> {
  const rl = createInterface({
    input: stdin,
    output: stdout,
  });

  const onSigint = () => {
    rl.close();
  };

  rl.once('SIGINT', onSigint);

  try {
    return await rl.question(prompt);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'AbortError' ||
        error.message.includes('readline was closed'))
    ) {
      throw new CliCancelledError();
    }

    throw error;
  } finally {
    rl.off('SIGINT', onSigint);
    rl.close();
  }
}

async function askHidden(prompt: string): Promise<string> {
  stdout.write(prompt);

  return new Promise<string>((resolve, reject) => {
    let value = '';
    const wasRaw = stdin.isRaw;

    const cleanup = () => {
      stdin.off('data', onData);
      if (stdin.isTTY) {
        stdin.setRawMode(Boolean(wasRaw));
      }
      stdin.pause();
    };

    const onData = (chunk: string) => {
      if (chunk.startsWith('\u001b')) {
        return;
      }

      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          cleanup();
          stdout.write('\n');
          resolve(value);
          return;
        }

        if (char === '\u0003' || char === '\u0004') {
          cleanup();
          stdout.write('\n');
          reject(new CliCancelledError());
          return;
        }

        if (char === '\u007f' || char === '\b') {
          const chars = Array.from(value);
          chars.pop();
          value = chars.join('');
          continue;
        }

        value += char;
      }
    };

    stdin.setEncoding('utf8');
    if (stdin.isTTY) {
      stdin.setRawMode(true);
    }
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  if (process.argv.slice(2).length > 0) {
    console.error(
      'Polecenie pnpm account:create działa wyłącznie interaktywnie i nie przyjmuje argumentów polecenia.',
    );
    process.exitCode = 1;
    return;
  }

  if (!stdin.isTTY || !stdout.isTTY) {
    console.error(
      'Polecenie pnpm account:create wymaga interaktywnego terminala (TTY), aby bezpiecznie ukryć wpisywane hasło.',
    );
    process.exitCode = 1;
    return;
  }

  let app: Awaited<
    ReturnType<typeof NestFactory.createApplicationContext>
  > | null = null;

  try {
    const { AppModule } = await import('../app.module.js');
    app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn'],
    });

    const configService = app.get(ConfigService);
    const departmentsService = app.get(DepartmentsService);
    const usersService = app.get(UsersService);

    const io: AccountCreateCliIo = {
      ask: askVisible,
      askHidden,
      print: (message) => console.log(message),
      printError: (message) => console.error(message),
    };

    const result = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        databaseTarget: {
          host: configService.getOrThrow<string>('DATABASE_HOST'),
          port: configService.getOrThrow<number>('DATABASE_PORT'),
          database: configService.getOrThrow<string>('DATABASE_NAME'),
        },
      },
      io,
    );

    if (result.status === 'error') {
      process.exitCode = 1;
    }
  } catch {
    console.error(
      'Nie udało się uruchomić kontekstu aplikacji lub połączyć z bazą danych.',
    );
    process.exitCode = 1;
  } finally {
    if (app) {
      await app.close();
    }
  }
}

await main();
