import { PassThrough } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { CliCancelledError } from './account-create.runner.js';
import { askHidden, askVisible } from './account-create.js';
import type { TerminalInputStream } from './account-create.js';

function createFakeTtyInput(): {
  input: PassThrough & TerminalInputStream;
  setRawMode: ReturnType<typeof vi.fn>;
} {
  const input = new PassThrough() as PassThrough & TerminalInputStream;
  const setRawMode = vi.fn((mode: boolean) => {
    input.isRaw = mode;
  });

  input.isTTY = true;
  input.isRaw = false;
  input.setRawMode = setRawMode;

  return { input, setRawMode };
}

describe('CLI terminal prompt handling (Ctrl+C and EOF)', () => {
  it('askHidden reads Unicode password with spaces and restores raw mode on Enter', async () => {
    const { input, setRawMode } = createFakeTtyInput();
    const output = new PassThrough();

    const promise = askHidden('Hasło: ', input, output);
    input.write('  hasło 🔥x\u007f  \r');

    await expect(promise).resolves.toBe('  hasło 🔥  ');
    expect(setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(setRawMode).toHaveBeenLastCalledWith(false);
    expect(input.isRaw).toBe(false);
  });

  it('askHidden cancels and restores raw mode on Ctrl+C', async () => {
    const { input, setRawMode } = createFakeTtyInput();
    const output = new PassThrough();

    const promise = askHidden('Hasło: ', input, output);
    input.write('partial-secret\u0003');

    await expect(promise).rejects.toBeInstanceOf(CliCancelledError);
    expect(setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(setRawMode).toHaveBeenLastCalledWith(false);
    expect(input.isRaw).toBe(false);
  });

  it('askHidden cancels and restores raw mode on stdin EOF (end/close)', async () => {
    const { input, setRawMode } = createFakeTtyInput();
    const output = new PassThrough();

    const promise = askHidden('Hasło: ', input, output);
    input.end();

    await expect(promise).rejects.toBeInstanceOf(CliCancelledError);
    expect(setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(setRawMode).toHaveBeenLastCalledWith(false);
    expect(input.isRaw).toBe(false);
  });

  it('askHidden cancels and restores raw mode on AbortSignal (SIGINT)', async () => {
    const { input, setRawMode } = createFakeTtyInput();
    const output = new PassThrough();
    const abortController = new AbortController();

    const promise = askHidden('Hasło: ', input, output, abortController.signal);
    abortController.abort();

    await expect(promise).rejects.toBeInstanceOf(CliCancelledError);
    expect(setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(setRawMode).toHaveBeenLastCalledWith(false);
    expect(input.isRaw).toBe(false);
  });

  it('askVisible cancels cleanly on AbortSignal (SIGINT)', async () => {
    const { input } = createFakeTtyInput();
    const output = new PassThrough();
    const abortController = new AbortController();

    const promise = askVisible(
      'Adres e-mail: ',
      input,
      output,
      abortController.signal,
    );
    abortController.abort();

    await expect(promise).rejects.toBeInstanceOf(CliCancelledError);
  });

  it('askVisible cancels cleanly on stdin EOF', async () => {
    const { input } = createFakeTtyInput();
    const output = new PassThrough();

    const promise = askVisible('Adres e-mail: ', input, output);
    input.end();

    await expect(promise).rejects.toBeInstanceOf(CliCancelledError);
  });
});
