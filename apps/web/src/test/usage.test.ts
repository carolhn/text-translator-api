import { calculateUsagePercentage, formatCharacters, getUsageLevel } from '@/lib/usage';
import { describe, expect, it } from 'vitest';

describe('calculateUsagePercentage', () => {
  it('calculates the consumed quota percentage', () => {
    expect(calculateUsagePercentage(125_000, 500_000)).toBe(25);
  });

  it('returns zero when no characters have been used', () => {
    expect(calculateUsagePercentage(0, 500_000)).toBe(0);
  });

  it('returns zero when the limit is zero', () => {
    expect(calculateUsagePercentage(100, 0)).toBe(0);
  });

  it('clamps the percentage to 100', () => {
    expect(calculateUsagePercentage(600_000, 500_000)).toBe(100);
  });

  it('does not return a negative percentage', () => {
    expect(calculateUsagePercentage(-100, 500_000)).toBe(0);
  });
});

describe('getUsageLevel', () => {
  it.each([
    [0, 'normal'],
    [79.9, 'normal'],
    [80, 'warning'],
    [94.9, 'warning'],
    [95, 'critical'],
    [100, 'critical'],
  ] as const)('returns the correct level for %s%%', (value, expected) => {
    expect(getUsageLevel(value)).toBe(expected);
  });
});

describe('formatCharacters', () => {
  it('formats numbers using the Brazilian Portuguese locale', () => {
    expect(formatCharacters(500_000)).toBe('500.000');
  });

  it('formats zero correctly', () => {
    expect(formatCharacters(0)).toBe('0');
  });
});
