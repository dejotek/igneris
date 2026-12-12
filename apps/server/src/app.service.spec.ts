import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import { AppService } from './app.service.js';

describe('AppService', () => {
  const query = vi.fn();
  let service: AppService;

  beforeEach(() => {
    query.mockReset();

    service = new AppService({
      query,
    } as unknown as DataSource);
  });

  it('should return ok when the database is available', async () => {
    query.mockResolvedValue([{ result: 1 }]);

    await expect(service.health()).resolves.toEqual({
      status: 'ok',
    });

    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('should return 503 when the database is unavailable', async () => {
    query.mockRejectedValue(new Error('Connection failed'));

    await expect(service.health()).rejects.toMatchObject({
      body: {
        type: 'urn:igneris:problem:database-unavailable',
        status: 503,
        code: 'DATABASE_UNAVAILABLE',
      },
    });
  });
});
