# End-to-End Testing

The project uses Playwright to validate critical user journeys in a real Chromium browser.

## Architecture

End-to-end tests exercise the frontend and backend using production builds.

The external DeepL provider is replaced by a deterministic local HTTP mock. No real API credentials or translation quota are required.

## Setup

Install project dependencies:

```bash
npm ci
```

Install Chromium:

```bash
npx playwright install chromium
```

## Commands

| Command                   | Description              |
| ------------------------- | ------------------------ |
| `npm run test:e2e`        | Run all end-to-end tests |
| `npm run test:e2e:ui`     | Open Playwright UI       |
| `npm run test:e2e:report` | Open the HTML report     |

## Test Coverage

- Translation with automatic language detection.
- Manual language selection.
- Input validation and redundant translation prevention.
- Translation provider errors.
- Translation history persistence, reuse and deletion.
- Theme persistence.
- Desktop and mobile layouts.
- Keyboard navigation.
- Offline behavior and PWA functionality.
- Copying translated text to the clipboard.
- Language swapping and bidirectional translation.

## Test Environment

| Service           | Port |
| ----------------- | ---- |
| Web application   | 4173 |
| Express API       | 3334 |
| DeepL mock server | 3335 |

Playwright starts and stops these services automatically.

## Continuous Integration

End-to-end tests run as part of the required Validate job in GitHub Actions.

Playwright reports, screenshots and traces are uploaded as workflow artifacts and retained for 14 days.

## Maintenance

- Prefer accessible locators such as `getByRole`.
- Avoid arbitrary timeouts.
- Keep tests independent and deterministic.
- Mock external services only.
- Never use real DeepL credentials.
- Update test scenarios when application behavior changes.
