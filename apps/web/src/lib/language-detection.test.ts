import { detectSourceLanguage } from '@/lib/language-detection';
import { detectAll } from 'tinyld';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('tinyld', () => ({
  detectAll: vi.fn(),
}));

const detectAllMock = vi.mocked(detectAll);

describe('detectSourceLanguage', () => {
  beforeEach(() => {
    detectAllMock.mockReset();
  });

  it.each(['', 'Hello', 'Olá', '1234567890', '😊😊😊'])(
    'returns null for insufficient input: %s',
    (text) => {
      expect(detectSourceLanguage(text)).toBeNull();
      expect(detectAllMock).not.toHaveBeenCalled();
    },
  );

  it('detects Portuguese with a reliable score', () => {
    detectAllMock.mockReturnValue([
      { lang: 'pt', accuracy: 0.95 },
      { lang: 'es', accuracy: 0.3 },
    ]);

    expect(detectSourceLanguage('Hoje está um dia muito bonito para passear.')).toBe('PT');
  });

  it('detects English with a reliable score', () => {
    detectAllMock.mockReturnValue([
      { lang: 'en', accuracy: 0.97 },
      { lang: 'de', accuracy: 0.2 },
    ]);

    expect(detectSourceLanguage('This is a beautiful day to spend outside.')).toBe('EN');
  });

  it('returns null when no language is detected', () => {
    detectAllMock.mockReturnValue([]);

    expect(detectSourceLanguage('This is a sufficiently long sample text.')).toBeNull();
  });

  it('returns null when confidence is too low', () => {
    detectAllMock.mockReturnValue([{ lang: 'en', accuracy: 0.5 }]);

    expect(detectSourceLanguage('This is a sufficiently long sample text.')).toBeNull();
  });

  it('returns null when language detection is ambiguous', () => {
    detectAllMock.mockReturnValue([
      { lang: 'pt', accuracy: 0.91 },
      { lang: 'es', accuracy: 0.88 },
    ]);

    expect(detectSourceLanguage('This is a sufficiently long sample text.')).toBeNull();
  });

  it('accepts a reliable result without a second match', () => {
    detectAllMock.mockReturnValue([{ lang: 'en', accuracy: 0.95 }]);

    expect(detectSourceLanguage('This is a sufficiently long sample text.')).toBe('EN');
  });
});
