# Continuous Integration

The project uses GitHub Actions to automatically validate
code quality before merging changes.

## Workflow

The CI workflow is defined in `.github/workflows/ci.yml`.

It runs on pushes and pull requests targeting `main`
and `develop`.

## Quality Checks

- Node.js version defined in `.nvmrc`
- Reproducible dependency installation
- Prettier formatting
- ESLint
- TypeScript type checking
- Automated tests with coverage
- Workspace builds

## Coverage Requirements

The following minimum coverage thresholds are enforced:

| Metric     | Backend (global) | Frontend (per file) |
| ---------- | ---------------- | ------------------- |
| Statements | 90%              | 90%                 |
| Branches   | 90%              | 90%                 |
| Functions  | 90%              | 90%                 |
| Lines      | 90%              | 90%                 |

Coverage reports are available as GitHub Actions
artifacts for 14 days.

## Branch Protection

The `main` and `develop` branches are protected.

- Pull requests are required.
- The `Validate` status check must pass.
- Branches must be up to date before merging.
- Force pushes and branch deletion are prohibited.

## Local Validation

Run the following commands before opening a pull request:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run test:coverage
npm run build --workspaces --if-present
```

If any required validation fails, the pull request
cannot be merged.
