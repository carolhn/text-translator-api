import type { OpenAPIV3 } from 'openapi-types';
import { env } from '../config/env';

function jsonResponse(description: string, schema: string) {
  return {
    description,
    content: {
      'application/json': {
        schema: {
          $ref: `#/components/schemas/${schema}`,
        },
      },
    },
  };
}

export const openApiDocument = {
  openapi: '3.0.3',

  info: {
    title: 'Text Translator API',
    version: '0.0.0',
    description:
      'REST API for text translation, supported languages and translation quota monitoring.',
  },

  servers: [
    {
      url: '/',
      description: 'Current API server',
    },
  ],

  tags: [{ name: 'Translation' }, { name: 'Languages' }, { name: 'Usage' }],

  paths: {
    '/translate': {
      post: {
        tags: ['Translation'],
        summary: 'Translate text',
        operationId: 'translateText',

        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/TranslateRequest',
              },
            },
          },
        },

        responses: {
          '200': jsonResponse('Translation completed successfully', 'TranslateResponse'),
          '400': jsonResponse('Invalid input, language or JSON', 'ApiError'),
          '413': jsonResponse('Request body exceeds the allowed size', 'ApiError'),
          '429': jsonResponse('Request rate limit exceeded', 'ApiError'),
          '500': jsonResponse('Unexpected internal error', 'ApiError'),
          '502': jsonResponse('Translation provider unavailable or invalid response', 'ApiError'),
          '503': jsonResponse('Daily budget or provider quota exceeded', 'ApiError'),
        },
      },
    },

    '/languages': {
      get: {
        tags: ['Languages'],
        summary: 'List supported languages',
        operationId: 'getLanguages',

        responses: {
          '200': jsonResponse('Supported source and target languages', 'LanguagesResponse'),
          '429': jsonResponse('Too many requests', 'ApiError'),
          '500': jsonResponse('Unexpected internal error', 'ApiError'),
          '502': jsonResponse('Provider unavailable or rejected request', 'ApiError'),
          '503': jsonResponse('Provider quota exceeded', 'ApiError'),
        },
      },
    },

    '/usage': {
      get: {
        tags: ['Usage'],
        summary: 'Get translation quota usage',
        operationId: 'getUsage',

        responses: {
          '200': jsonResponse('Current provider quota usage', 'UsageResponse'),
          '429': jsonResponse('Too many requests', 'ApiError'),
          '500': jsonResponse('Unexpected internal error', 'ApiError'),
          '502': jsonResponse('Provider unavailable or rejected request', 'ApiError'),
          '503': jsonResponse('Provider quota exceeded', 'ApiError'),
        },
      },
    },
  },

  components: {
    schemas: {
      TranslateRequest: {
        type: 'object',
        required: ['text', 'targetLang'],

        properties: {
          text: {
            type: 'string',
            minLength: 1,
            description: `Text to translate. Maximum ${env.MAX_TEXT_LENGTH} UTF-16 code units after trimming.`,
            example: 'Hello, world!',
          },

          targetLang: {
            type: 'string',
            description: 'Target language code, 2 to 10 characters after trimming.',
            example: 'PT-BR',
          },

          sourceLang: {
            type: 'string',
            description:
              'Optional source language code, 2 to 10 characters after trimming. Omit it for automatic detection.',
            example: 'EN',
          },
        },
      },

      TranslateResponse: {
        type: 'object',
        required: ['translatedText', 'detectedSourceLang'],

        properties: {
          translatedText: {
            type: 'string',
            example: 'Olá, mundo!',
          },

          detectedSourceLang: {
            type: 'string',
            example: 'EN',
          },
        },
      },

      Language: {
        type: 'object',
        required: ['code', 'name'],

        properties: {
          code: {
            type: 'string',
            example: 'EN',
          },

          name: {
            type: 'string',
            example: 'English',
          },
        },
      },

      LanguagesResponse: {
        type: 'object',
        required: ['source', 'target'],

        properties: {
          source: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/Language',
            },
          },

          target: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/Language',
            },
          },
        },
      },

      UsageResponse: {
        type: 'object',
        required: ['usedCharacters', 'limitCharacters', 'remainingCharacters'],

        properties: {
          usedCharacters: {
            type: 'integer',
            minimum: 0,
            example: 300,
          },

          limitCharacters: {
            type: 'integer',
            minimum: 0,
            example: 1000000,
          },

          remainingCharacters: {
            type: 'integer',
            minimum: 0,
            example: 999700,
          },
        },
      },

      ApiError: {
        type: 'object',
        required: ['code', 'message'],

        properties: {
          code: {
            type: 'string',
            example: 'VALIDATION_ERROR',
          },

          message: {
            type: 'string',
            example: 'Invalid translation request',
          },
        },
      },
    },
  },
} satisfies OpenAPIV3.Document;
