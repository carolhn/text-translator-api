export const WARNING_THRESHOLD = 80;
export const CRITICAL_THRESHOLD = 95;

export type UsageLevel = 'normal' | 'warning' | 'critical';

export function calculateUsagePercentage(usedCharacters: number, limitCharacters: number): number {
  if (limitCharacters <= 0) return 0;

  const percentage = (usedCharacters / limitCharacters) * 100;

  return Math.min(100, Math.max(0, percentage));
}

export function getUsageLevel(percentage: number): UsageLevel {
  if (percentage >= CRITICAL_THRESHOLD) return 'critical';
  if (percentage >= WARNING_THRESHOLD) return 'warning';

  return 'normal';
}

export function formatCharacters(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
