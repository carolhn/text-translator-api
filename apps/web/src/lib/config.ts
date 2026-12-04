const DEFAULT_MAX_TEXT_LENGTH = 1500;

const configuredMaxTextLength = Number(import.meta.env.VITE_MAX_TEXT_LENGTH);

export const MAX_TEXT_LENGTH =
  Number.isSafeInteger(configuredMaxTextLength) && configuredMaxTextLength > 0
    ? configuredMaxTextLength
    : DEFAULT_MAX_TEXT_LENGTH;
