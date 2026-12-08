import type { UsageResponse } from '@translator/shared';
import { recordMetric } from '../lib/metrics';
import { getUsage as getDeepLUsage } from '../providers/deepl';

export async function getUsage(): Promise<UsageResponse> {
  const { character_count, character_limit } = await getDeepLUsage();

  const usage: UsageResponse = {
    usedCharacters: character_count,
    limitCharacters: character_limit,
    remainingCharacters: Math.max(character_limit - character_count, 0),
  };

  recordMetric({
    event: 'quota.snapshot',
    ...usage,
  });

  return usage;
}
