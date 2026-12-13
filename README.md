# QuizMate

QuizMate is a full-stack quiz platform for creating, sharing, and hosting interactive quizzes with real-time multiplayer sessions and AI-assisted question generation.

Live demo: [https://thankful-glacier-086d82100.6.azurestaticapps.net](https://thankful-glacier-086d82100.6.azurestaticapps.net)

## Overview

- **Live Sessions**: Host real-time multiplayer quizzes with join codes, host flow controls, and live leaderboards.
- **AI Quiz Generation**: Generate questions with configurable topics, difficulty, counts, and explanations.
- **Assessment Mode**: Timed quiz-taking interface with automated scoring, result breakdowns, and explanations.
- **Content Discovery**: Categorized and tagged quizzes with personal library management.

## Tech Stack

| Layer | Technologies |
|---|---|
| Backend | ASP.NET Core 8.0, Entity Framework Core, PostgreSQL, Redis, SignalR, Hangfire |
| Frontend | React, TypeScript, Tailwind CSS |
| AI Service | Python, FastAPI, LangChain, Google Gemini |

## Quick Start

Run the full local stack (API, frontend, PostgreSQL, Redis, MinIO, and mock AI service) using Docker with Compose v2:

```bash
docker compose up -d
```

| Service | Address | Notes |
|---|---|---|
| Frontend (`web`) | http://localhost:3000 | Vite dev server |
| API (`api`) | http://localhost:5118 | Swagger available at `/swagger` |
| PostgreSQL (`db`) | `127.0.0.1:5433` | Credentials: `quizmate` / `quizmate_dev` |
| Redis (`redis`) | `127.0.0.1:6379` | Cache and SignalR backplane |
| MinIO (`minio`) | http://localhost:9000 | Console at http://localhost:9001 (`quizmate` / `quizmate_dev`) |

Seeded local accounts (`admin`, `user`, `student`, `teacher`, `parent`) use `<username>@quizmate.test` and password `Quizmate1!`.

```bash
docker compose down      # stop services, keep volumes
docker compose down -v   # stop services and remove volumes
```

## Documentation

- [Backend Development](docs/backend-development.md) — architecture, background jobs, migrations, and tests
- [Container Deployment](docs/container-deployment.md) — production build, environment configuration, and release workflow

## License

MIT License.
