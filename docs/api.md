# API Documentation

The Text Translator API provides an OpenAPI 3.0.3 specification and interactive documentation through Swagger UI.

## Getting Started

Enable API documentation in the root `.env` file:

```dotenv
API_DOCS_ENABLED=true
```

Start the development server:

```bash
npm run dev:api
```

## Documentation Endpoints

| Endpoint            | Description                          |
| ------------------- | ------------------------------------ |
| `GET /docs/`        | Interactive Swagger UI documentation |
| `GET /openapi.json` | OpenAPI specification in JSON format |

Swagger UI is available at http://localhost:3333/docs/.

## Supported API Endpoints

| Method | Endpoint     | Description                           |
| ------ | ------------ | ------------------------------------- |
| POST   | `/translate` | Translate text into a target language |
| GET    | `/languages` | Retrieve supported languages          |
| GET    | `/usage`     | Retrieve translation quota usage      |

## Security

- API documentation is disabled by default.
- Enable documentation explicitly using `API_DOCS_ENABLED=true`.
- Keep documentation disabled in production unless intentional public access is required.
- Provider credentials are not included in the OpenAPI specification.
- External Swagger validation is disabled.
- Requests executed through Swagger UI are subject to the existing API rate limits and translation budget.

## Validation

Validate the OpenAPI specification and documentation routes:

```bash
npm run test -w @translator/api -- src/docs/openapi.test.ts src/routes/docs.test.ts
```

Run the complete project validation:

```bash
npm run validate
```

## Maintenance

The OpenAPI specification is maintained in `apps/api/src/docs/openapi.ts`.

When changing API endpoints, request validation, response schemas or error responses, update the OpenAPI specification and its tests accordingly.
