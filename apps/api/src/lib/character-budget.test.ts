import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCharacterBudget } from './character-budget';

describe('character budget', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows translations within the daily budget', () => {
    const budget = createCharacterBudget(10);

    expect(() => budget.reserve('Hello')).not.toThrow();
    expect(() => budget.reserve('World')).not.toThrow();
  });

  it('rejects translations exceeding the daily budget', () => {
    const budget = createCharacterBudget(5);

    budget.reserve('Hello');

    expect(() => budget.reserve('A')).toThrow('Daily translation budget exceeded');
  });

  it('does not consume budget for rejected reservations', () => {
    const budget = createCharacterBudget(5);

    expect(() => budget.reserve('Hello!')).toThrow();
    expect(() => budget.reserve('Hello')).not.toThrow();
  });

  it('counts Unicode code points correctly', () => {
    const budget = createCharacterBudget(1);

    expect(() => budget.reserve('😀')).not.toThrow();
    expect(() => budget.reserve('A')).toThrow();
  });

  it('resets the budget on the next UTC day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T23:59:00Z'));

    const budget = createCharacterBudget(5);

    budget.reserve('Hello');

    expect(() => budget.reserve('A')).toThrow();

    vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));

    expect(() => budget.reserve('World')).not.toThrow();
  });
});
