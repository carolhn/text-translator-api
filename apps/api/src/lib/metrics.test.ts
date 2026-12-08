import { afterEach, describe, expect, it, vi } from 'vitest';
import { recordMetric } from './metrics';

describe('operational metrics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('records cache hit metrics', () => {
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});

    recordMetric({
      event: 'translation.cache_hit',
    });

    const log = JSON.parse(String(consoleLog.mock.calls[0]?.[0]));

    expect(log).toEqual({
      timestamp: expect.any(String),
      level: 'info',
      event: 'translation.cache_hit',
    });
  });

  it('records provider request metrics', () => {
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});

    recordMetric({
      event: 'translation.provider_request',
      reservedCharacters: 10,
      dailyReservedCharacters: 50,
      dailyLimitCharacters: 10_000,
    });

    const log = JSON.parse(String(consoleLog.mock.calls[0]?.[0]));

    expect(log).toEqual({
      timestamp: expect.any(String),
      level: 'info',
      event: 'translation.provider_request',
      reservedCharacters: 10,
      dailyReservedCharacters: 50,
      dailyLimitCharacters: 10_000,
    });
  });

  it('records quota snapshots', () => {
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});

    recordMetric({
      event: 'quota.snapshot',
      usedCharacters: 100,
      limitCharacters: 500,
      remainingCharacters: 400,
    });

    const log = JSON.parse(String(consoleLog.mock.calls[0]?.[0]));

    expect(log).toEqual({
      timestamp: expect.any(String),
      level: 'info',
      event: 'quota.snapshot',
      usedCharacters: 100,
      limitCharacters: 500,
      remainingCharacters: 400,
    });
  });
});
