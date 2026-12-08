type Metric =
  | {
      event: 'translation.cache_hit';
    }
  | {
      event: 'translation.coalesced';
    }
  | {
      event: 'translation.provider_request';
      reservedCharacters: number;
      dailyReservedCharacters: number;
      dailyLimitCharacters: number;
    }
  | {
      event: 'quota.snapshot';
      usedCharacters: number;
      limitCharacters: number;
      remainingCharacters: number;
    };

export function recordMetric(metric: Metric): void {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      ...metric,
    }),
  );
}
