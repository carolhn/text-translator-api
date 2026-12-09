# Continuous Deployment

The Text Translator application is hosted on Render and deployed through GitHub Actions.

## Production Architecture

| Service              | Platform           | Runtime            |
| -------------------- | ------------------ | ------------------ |
| Backend              | Render Web Service | Docker and Node.js |
| Frontend             | Render Static Site | React and Vite     |
| CI/CD                | GitHub Actions     | Ubuntu runner      |
| Translation provider | DeepL              | External API       |

## Production URLs

- Backend: https://text-translator-api-whov.onrender.com
- Frontend: FRONTEND_URL

Both services are available over HTTPS.

## Branch Strategy

- `develop`: Integration branch.
- `main`: Production deployment branch.

Production deployments run only after successful CI validation on pushes to `main`.

Render automatic deployments must remain disabled.

## GitHub Environment

The deployment workflow uses the `production` environment, restricted to the `main` branch.

### Secrets

| Name             | Description                                       |
| ---------------- | ------------------------------------------------- |
| `RENDER_API_KEY` | Render API credential with deployment permissions |

### Variables

| Name                    | Description                        |
| ----------------------- | ---------------------------------- |
| `RENDER_API_SERVICE_ID` | Backend Render service identifier  |
| `RENDER_WEB_SERVICE_ID` | Frontend Render service identifier |
| `PRODUCTION_API_URL`    | Public backend URL                 |
| `PRODUCTION_WEB_URL`    | Public frontend URL                |

DeepL credentials are configured exclusively in the Render backend environment.

## Deployment Pipeline

1. Validate formatting, linting and TypeScript.
2. Run automated tests and enforce coverage thresholds.
3. Build the workspaces.
4. Run Playwright end-to-end tests.
5. Validate Docker image builds.
6. Deploy the backend using the validated commit SHA.
7. Wait for successful backend deployment.
8. Deploy the frontend using the same commit SHA.
9. Wait for successful frontend deployment.
10. Execute production smoke tests.

A failed validation prevents production deployment.

A failed deployment or smoke test marks the workflow as failed.

## Production Configuration

The backend uses production environment variables configured in Render.

- `NODE_ENV=production`
- `API_DOCS_ENABLED=false`
- `WEB_ORIGINS` must match the public frontend origin.
- `DEEPL_API_KEY` must never be exposed to the frontend.
- Translation rate limits and character budgets must remain enabled.

The frontend uses `VITE_API_URL` to communicate with the backend.

## Smoke Tests

Production smoke tests verify:

- Frontend availability.
- PWA manifest.
- Service worker availability.
- Supported languages endpoint.
- Translation quota endpoint.
- CORS configuration.

Automated smoke tests do not submit translations to the provider.

## Monitoring

Render provides service metrics, application logs and deployment failure notifications.

Monitor the following structured application events:

- `request.completed`
- `translation.cache_hit`
- `translation.coalesced`
- `translation.provider_request`
- `quota.snapshot`

Review HTTP errors, response times, rate limits and quota consumption regularly.

Automatic alerts for quota usage and application error rates are not currently configured.

## Rollback Procedure

If a production deployment introduces a regression:

1. Pause further merges into `main` and check for active deployment workflows.
2. Review GitHub Actions and Render logs.
3. Open the affected service in the Render Dashboard.
4. Navigate to the deployment history.
5. Identify a previous known-good deployment.
6. Confirm that its environment configuration is still valid.
7. Select Rollback and confirm.
8. Roll back the other service if required for compatibility.
9. Verify production smoke tests and application functionality.
10. Prepare a fix or revert through the normal pull request workflow.

Keep Render automatic deployments disabled.

Automatic rollback is not currently implemented.

## Known Limitations

- Render Free instances may spin down during inactivity.
- Cold starts may cause delayed responses or frontend request timeouts.
- Translation caching, rate limits and daily character budgets are stored in memory and reset when the backend restarts.
- Users may share rate limits because the API does not trust unverified reverse proxy addresses.
- The available DeepL quota limits total translation usage.
- Offline mode supports cached application assets and previously saved translations, but not new translations.

## Manual Verification

After deployment, verify successful translation, quota display, translation history, theme persistence, responsive layout, PWA installation and offline access.
