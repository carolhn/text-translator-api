import { createAppError } from '../errors/app-error';

export function createCharacterBudget(dailyLimit: number) {
  let currentDay = '';
  let usedCharacters = 0;

  function reserve(text: string) {
    const today = new Date().toISOString().slice(0, 10);

    if (today !== currentDay) {
      currentDay = today;
      usedCharacters = 0;
    }

    const characters = Array.from(text).length;

    if (usedCharacters + characters > dailyLimit) {
      throw createAppError(
        503,
        'DAILY_BUDGET_EXCEEDED',
        'Daily translation budget exceeded. Please try again tomorrow.',
      );
    }

    usedCharacters += characters;

    return {
      reservedCharacters: characters,
      dailyReservedCharacters: usedCharacters,
      dailyLimitCharacters: dailyLimit,
    };
  }

  return { reserve };
}
