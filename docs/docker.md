# Docker

The Text Translator application supports containerized execution using Docker and Docker Compose.

## Prerequisites

- Docker Engine or Docker Desktop.
- Docker Compose v2.
- A valid DeepL API key.

## Architecture

The application uses two independent containers:

| Service | Technology          | Port |
| ------- | ------------------- | ---- |
| API     | Node.js and Express | 3333 |
| Web     | Nginx and React     | 8080 |

Both containers use multi-stage builds and run as non-root users.

## Environment Configuration

Copy `.env.example` to `.env` and configure `DEEPL_API_KEY`.

The API receives its configuration at runtime. The frontend API URL is configured during the Docker image build.

Environment files are excluded from Docker build contexts.

## Running the Application

Build and start both containers:

```bash
docker compose up --build -d
```

The web application is available at http://localhost:8080.

The API is available at http://localhost:3333.

## Common Commands

| Command                        | Description                                |
| ------------------------------ | ------------------------------------------ |
| `docker compose up -d`         | Start the application                      |
| `docker compose up --build -d` | Rebuild and start the application          |
| `docker compose ps`            | Display service status                     |
| `docker compose logs -f`       | Follow application logs                    |
| `docker compose stop`          | Stop containers                            |
| `docker compose down`          | Stop and remove containers and the network |

## Production Images

The backend image contains the compiled API and production dependencies.

The frontend image contains the production build served by an unprivileged Nginx server, including SPA navigation and PWA assets.

## Security

- Containers run as non-root users.
- DeepL credentials are never embedded in Docker images.
- Local environment files are excluded from build contexts.
- Published ports are bound to the local loopback interface.
- API documentation should remain disabled in production unless explicitly required.

## Continuous Integration

The GitHub Actions workflow validates both Docker image builds using the Node.js version defined in `.nvmrc`.

Image builds do not require real DeepL credentials.

## Troubleshooting

### Docker Engine unavailable

Ensure Docker Desktop or Docker Engine is running.

### Port already in use

Stop other processes or containers using ports 3333 or 8080.

### Frontend cannot reach the API

Verify the container status, backend logs, frontend API URL and allowed CORS origins.

### Invalid DeepL credentials

Verify the API key configured in `.env` and recreate the containers.

Never commit environment files containing credentials.
