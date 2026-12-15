import 'reflect-metadata';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { pathToFileURL } from 'node:url';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AuthService } from '../modules/auth/auth.service.js';
import { DepartmentsService } from '../modules/departments/departments.service.js';
import { UsersService } from '../modules/users/users.service.js';
import {
  CliCancelledError,
  runAccountCreateCli,
} from './account-create.runner.js';
import type { AccountCreateCliIo } from './account-create.runner.js';

export interface TerminalInputStream extends NodeJS.ReadableStream {
  isTTY?: boolean;
  isRaw?: boolean;
  setRawMode?: (mode: boolean) => void;
}

function isReadlineClosedError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const code = (error as Error & { code?: unknown }).code;

  return (
    error.name === 'AbortError' ||
    code === 'ABORT_ERR' ||
    code === 'ERR_USE_AFTER_CLOSE' ||
    error.message.includes('readline was closed')
  );
}

export async function askVisible(
  prompt: string,
  input: TerminalInputStream = stdin,
  output: NodeJS.WritableStream = stdout,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) {
    throw new CliCancelledError();
  }

  const promptAbort = new AbortController();
  const onParentAbort = () => {
    promptAbort.abort();
  };

  signal?.addEventListener('abort', onParentAbort, { once: true });

  const rl = createInterface({
    input,
    output,
  });

  const onSigint = () => {
    promptAbort.abort();
    rl.close();
  };

  const onClose = () => {
    promptAbort.abort();
  };

  rl.once('SIGINT', onSigint);
  rl.once('close', onClose);

  try {
    return await rl.question(prompt, { signal: promptAbort.signal });
  } catch (error) {
    if (promptAbort.signal.aborted || isReadlineClosedError(error)) {
      throw new CliCancelledError();
    }

    throw error;
  } finally {
    signal?.removeEventListener('abort', onParentAbort);
    rl.off('SIGINT', onSigint);
    rl.off('close', onClose);
    rl.close();
  }
}

export async function askHidden(
  prompt: string,
  input: TerminalInputStream = stdin,
  output: NodeJS.WritableStream = stdout,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) {
    throw new CliCancelledError();
  }

  output.write(prompt);

  return new Promise<string>((resolvePrompt, rejectPrompt) => {
    let value = '';
    let settled = false;
    const wasRaw = Boolean(input.isRaw);

    const cleanup = () => {
      input.off('data', onData);
      input.off('end', onClosed);
      input.off('close', onClosed);
      signal?.removeEventListener('abort', onAbort);

      if (input.isTTY && typeof input.setRawMode === 'function') {
        input.setRawMode(wasRaw);
      }

      input.pause();
    };

    const cancel = () => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      output.write('\n');
      rejectPrompt(new CliCancelledError());
    };

    const finish = () => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      output.write('\n');
      resolvePrompt(value);
    };

    const onClosed = () => {
      cancel();
    };

    const onAbort = () => {
      cancel();
    };

    const onData = (rawChunk: string | Buffer) => {
      const chunk =
        typeof rawChunk === 'string' ? rawChunk : rawChunk.toString('utf8');

      if (chunk.startsWith('\u001b')) {
        return;
      }

      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          finish();
          return;
        }

        if (char === '\u0003' || char === '\u0004') {
          cancel();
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

    input.setEncoding('utf8');
    if (input.isTTY && typeof input.setRawMode === 'function') {
      input.setRawMode(true);
    }

    input.resume();
    input.on('data', onData);
    input.once('end', onClosed);
    input.once('close', onClosed);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function restoreTerminal(): void {
  if (stdin.isTTY && stdin.isRaw) {
    stdin.setRawMode(false);
  }

  stdin.pause();
}

function isDirectExecution(): boolean {
  const entryPath = process.argv[1];

  if (!entryPath) {
    return false;
  }

  return pathToFileURL(resolve(entryPath)).href === import.meta.url;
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

  const abortController = new AbortController();
  const onSignal = () => {
    restoreTerminal();
    abortController.abort();
  };

  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  let app: Awaited<
    ReturnType<typeof NestFactory.createApplicationContext>
  > | null = null;

  try {
    const { AppModule } = await import('../app.module.js');
    app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn'],
    });

    if (abortController.signal.aborted) {
      console.log('Operacja została anulowana. Nie zapisano żadnych danych.');
      return;
    }

    const configService = app.get(ConfigService);
    const departmentsService = app.get(DepartmentsService);
    const usersService = app.get(UsersService);
    const authService = app.get(AuthService);

    const io: AccountCreateCliIo = {
      ask: (prompt) =>
        askVisible(prompt, stdin, stdout, abortController.signal),
      askHidden: (prompt) =>
        askHidden(prompt, stdin, stdout, abortController.signal),
      print: (message) => console.log(message),
      printError: (message) => console.error(message),
    };

    const result = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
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
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    restoreTerminal();

    if (app) {
      await app.close();
    }
  }
}

if (isDirectExecution()) {
  await main();
}
