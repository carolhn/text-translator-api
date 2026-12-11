import { detectSourceLanguage } from '@/lib/language-detection';
import { describe, expect, it } from 'vitest';

describe('language detection integration', () => {
  it.each([
    ['eu tenho um gato', 'PT'],
    ['Good morning', 'EN'],
    ['Eu gosto de estudar programação', 'PT'],
  ])('detects the language of "%s"', (text, expected) => {
    expect(detectSourceLanguage(text)).toBe(expected);
  });

  it.each([
    'ola mundo',
    'olá mundo',
    'Hello, world!',
    'Hola mundo',
    'Bom dia',
    'Bonjour',
    'I have a cat',
  ])('returns null for ambiguous or insufficient input: "%s"', (text) => {
    expect(detectSourceLanguage(text)).toBeNull();
  });
});
