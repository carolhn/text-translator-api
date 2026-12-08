# API Security and Quota Protection

## Overview

The Text Translator API implements multiple protection
layers to prevent abusive requests, protect the DeepL
quota and preserve service availability.

## Rate Limiting

| Endpoint        | Requests per IP | Window     |
| --------------- | --------------- | ---------- |
| POST /translate | 20              | 60 seconds |
| GET /languages  | 60              | 60 seconds |
| GET /usage      | 60              | 60 seconds |

Each endpoint has an independent rate limiter.

Requests exceeding the configured limit receive HTTP 429.

## Character Budget

The API enforces a configurable daily budget of 10,000
Unicode code points per backend process.

The budget resets at midnight UTC.

Cached translations and identical concurrent requests
do not consume additional budget.

Characters are reserved before calling the provider.
Failed provider requests do not release reservations,
because their billing status may be uncertain.

## Request Deduplication

Concurrent identical translation requests share the same
pending operation, reducing unnecessary provider calls.

Pending operations are removed after success or failure.

## Input and Response Validation

- Translation text length is limited to 1,500 characters.
- JSON request bodies are limited to 16 KiB by default.
- DeepL response payloads are validated using Zod.
- Malformed provider responses return HTTP 502.

## Error Responses

| Code                    | HTTP Status |
| ----------------------- | ----------- |
| RATE_LIMITED            | 429         |
| PAYLOAD_TOO_LARGE       | 413         |
| DAILY_BUDGET_EXCEEDED   | 503         |
| QUOTA_EXCEEDED          | 503         |
| TRANSLATION_UNAVAILABLE | 502         |

## Trusted Proxies

Forwarded client addresses are not trusted by default.

Trusted proxy addresses must be explicitly configured
through `TRUST_PROXY_CIDRS`.

Production configuration must match the actual hosting
infrastructure.

## Credential Protection

- DeepL credentials are stored exclusively on the backend.
- Environment files containing credentials are not committed.
- Provider errors return sanitized messages.
- Unexpected errors do not expose raw error objects in logs.
- Automated tests use mocked provider responses.

CORS is not an authentication or authorization mechanism.

## Configuration

| Variable               | Default |
| ---------------------- | ------- |
| RATE_LIMIT_WINDOW_MS   | 60000   |
| RATE_LIMIT_MAX         | 20      |
| READ_RATE_LIMIT_MAX    | 60      |
| DAILY_CHARACTER_BUDGET | 10000   |
| MAX_TEXT_LENGTH        | 1500    |
| MAX_REQUEST_BODY_BYTES | 16384   |
| TRUST_PROXY_CIDRS      | Empty   |

## Known Limitations

Rate limiting, character budgets, translation caches
and pending requests are stored in memory.

Restarting the backend resets these protections.
Multiple backend instances maintain independent state.

A shared persistent store is required to enforce a
deployment-wide daily budget across instances and restarts.

Before production deployment, verify the provider-level
quota or cost controls and the trusted proxy configuration.

The API currently supports anonymous users. Per-IP rate
limiting does not replace authentication.

## Automated Testing

Security-related tests cover rate limiting, quota protection,
concurrent translations, oversized request bodies,
trusted proxies and provider response validation.

All tests are executed by the Continuous Integration
workflow before merging changes.
