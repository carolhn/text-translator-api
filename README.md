# Text Translator

A full-stack Progressive Web App (PWA) for text translation, powered by the DeepL API.

Built with React, TypeScript and Express, with a focus on performance, accessibility, security, maintainability and software engineering best practices.

![CI](https://github.com/carolhn/text-translator-api/actions/workflows/ci.yml/badge.svg?branch=develop)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white)

## Live Demo

**[Open Text Translator](https://text-translator-web.onrender.com/)**

The application is hosted on Render.

> The free hosting tier may introduce cold starts after periods of inactivity.

## Features

- Text translation powered by DeepL.
- Automatic source language detection.
- Manual source and target language selection.
- Preferred language grouping for easier selection.
- Language swapping with automatic detection and regional variant support.
- Prevention of redundant translations.
- Translation history with local persistence.
- Reuse and deletion of previous translations.
- Light and dark themes with persistent preferences.
- Responsive and accessible interface.
- Installable Progressive Web App.
- Offline access to previously saved translations.
- Translation caching and concurrent request deduplication.
- Rate limiting and daily character budget protection.
- Structured error handling and operational logging.
- Copy translated text to the clipboard with visual feedback.

New translations require an internet connection.

## Tech Stack

| Layer                        | Technologies                       |
| ---------------------------- | ---------------------------------- |
| Frontend                     | React, TypeScript, Vite            |
| UI                           | Tailwind CSS, shadcn/ui            |
| Backend                      | Node.js, Express, TypeScript       |
| Validation                   | Zod                                |
| Translation                  | DeepL API                          |
| PWA                          | Vite PWA Plugin, Workbox           |
| Unit and integration testing | Vitest, Testing Library, Supertest |
| End-to-end testing           | Playwright                         |
| Code quality                 | ESLint, Prettier                   |
| API documentation            | OpenAPI, Swagger UI                |
| Containerization             | Docker, Docker Compose, Nginx      |
| CI/CD                        | GitHub Actions                     |
| Hosting                      | Render                             |

## Architecture

The project is organized as an npm workspaces monorepo.

```mermaid
flowchart LR
    User[User] --> Web[React PWA]
    Web --> API[Express API]
    Web --> History[Local Translation History]
    API --> Cache[In-memory Cache]
    API --> DeepL[DeepL API]
```

### Project Structure

```text
text-translator-api/
├── apps/
│   ├── api/              # Express REST API
│   └── web/              # React PWA
├── packages/
│   └── shared/           # Shared TypeScript contracts
├── e2e/                  # Playwright tests and provider mock
├── docs/                 # Technical documentation
├── .github/
│   ├── scripts/          # Deployment and smoke test scripts
│   └── workflows/        # CI/CD workflows
├── compose.yaml
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- Git
- A valid DeepL API key

### Installation

```bash
git clone https://github.com/carolhn/text-translator-api.git
cd text-translator-api
npm ci
```

### Environment Configuration

Copy `.env.example` to `.env`.

Linux or macOS:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure your DeepL API credentials:

```dotenv
DEEPL_API_KEY=your-deepl-api-key
DEEPL_API_URL=https://api-free.deepl.com
```

### Environment Variables

| Variable                        | Description                          |
| ------------------------------- | ------------------------------------ |
| `DEEPL_API_KEY`                 | DeepL authentication key             |
| `DEEPL_API_URL`                 | Translation provider base URL        |
| `PORT`                          | Backend HTTP port                    |
| `WEB_ORIGINS`                   | Allowed frontend origins             |
| `VITE_API_URL`                  | Frontend API base URL                |
| `MAX_TEXT_LENGTH`               | Maximum translation input length     |
| `RATE_LIMIT_MAX`                | Translation request limit            |
| `READ_RATE_LIMIT_MAX`           | Read request limit                   |
| `DAILY_CHARACTER_BUDGET`        | Daily translation character budget   |
| `TRANSLATION_CACHE_TTL_MS`      | Translation cache lifetime           |
| `TRANSLATION_CACHE_MAX_ENTRIES` | Maximum cached translations          |
| `TRUST_PROXY_CIDRS`             | Trusted reverse proxy addresses      |
| `API_DOCS_ENABLED`              | Enable interactive API documentation |

See `.env.example` for the complete configuration.

Never commit API credentials or expose them through frontend environment variables.

### Running Locally

Start the frontend and backend:

```bash
npm run dev
```

| Service    | URL                         |
| ---------- | --------------------------- |
| Frontend   | http://localhost:3001       |
| Backend    | http://localhost:3333       |
| Swagger UI | http://localhost:3333/docs/ |

Swagger UI requires `API_DOCS_ENABLED=true`.

## Docker

Build and start the application:

```bash
docker compose up --build -d
```

The containerized frontend is available at http://localhost:8080.

Stop the application:

```bash
docker compose down
```

See the [Docker documentation](docs/docker.md) for more details.

## API

| Method | Endpoint        | Description                   |
| ------ | --------------- | ----------------------------- |
| POST   | `/translate`    | Translate text                |
| GET    | `/languages`    | Retrieve supported languages  |
| GET    | `/docs/`        | Interactive API documentation |
| GET    | `/openapi.json` | OpenAPI specification         |

The documentation endpoints are available only when explicitly enabled.

### Translation Request

```json
{
  "text": "Hello, world!",
  "targetLang": "PT-BR"
}
```

### Translation Response

```json
{
  "translatedText": "Olá, mundo!",
  "detectedSourceLang": "EN"
}
```

See the [API documentation](docs/api.md) for more information.

## Testing

The project includes unit, integration and end-to-end tests.

```bash
npm test
npm run test:coverage
```

### Coverage Requirements

The CI pipeline enforces a minimum coverage threshold of 90% for:

- Statements
- Branches
- Functions
- Lines

Coverage is enforced globally for the backend and per file for the frontend, according to the configured coverage scope.

### End-to-End Testing

Install the Chromium browser:

```bash
npx playwright install chromium
```

Run the tests:

```bash
npm run test:e2e
```

Open the interactive test runner:

```bash
npm run test:e2e:ui
```

End-to-end tests use a deterministic local DeepL mock and do not require real provider credentials.

## Code Quality

Run the complete project validation:

```bash
npm run validate
```

Automatically format and validate the project:

```bash
npm run validate:fix
```

The validation pipeline includes formatting, linting, type checking, test coverage and production builds.

## CI/CD

The project uses GitHub Actions for continuous integration and deployment.

```mermaid
flowchart TD
    A[Push or Pull Request] --> B[Quality Checks]
    B --> C[Automated Tests and Coverage]
    C --> D[Production Builds]
    D --> E[End-to-End Tests]
    E --> F[Docker Build Validation]
    F --> G{Push to main?}
    G -->|Yes| H[Deploy Backend]
    H --> I[Deploy Frontend]
    I --> J[Production Smoke Tests]
    G -->|No| K[CI Complete]
```

Production deployments are configured to run only after successful CI validation on the `main` branch.

## Security

- Server-side provider credentials.
- Configurable CORS policies.
- Request rate limiting.
- Daily translation character budget.
- Request body size limits.
- Input and provider response validation.
- Sanitized error responses.
- Structured logs without sensitive translation content.
- Non-root Docker containers.
- Restricted production deployment credentials.

See the [Security documentation](docs/security.md).

## Known Limitations

- Free hosting may introduce cold starts.
- New translations require internet connectivity.
- Translation availability depends on the DeepL API quota.
- In-memory caches, rate limits and daily budgets reset when the backend restarts.
- Users may share proxy-based rate limits until trusted ingress addresses are verified.
- Production rollback is manual.

## Documentation

| Document                             | Description                         |
| ------------------------------------ | ----------------------------------- |
| [API](docs/api.md)                   | OpenAPI and Swagger UI              |
| [Continuous Integration](docs/ci.md) | Quality gates and branch protection |
| [Deployment](docs/deployment.md)     | Production deployment and rollback  |
| [Docker](docs/docker.md)             | Containerized execution             |
| [End-to-End Testing](docs/e2e.md)    | Playwright setup and test scenarios |
| [Monitoring](docs/monitoring.md)     | Operational logs and metrics        |
| [Security](docs/security.md)         | Security controls and configuration |

## Author

Developed by [carolhn](https://github.com/carolhn).
