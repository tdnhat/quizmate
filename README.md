# QuizMate

QuizMate is a modern, feature-rich quiz platform that enables users to create, share, and participate in interactive quizzes across various categories. The platform combines intuitive UI with advanced features like real-time multiplayer sessions and AI-powered quiz generation.

## 🌐 Live Demo

Try QuizMate now: [https://thankful-glacier-086d82100.6.azurestaticapps.net](https://thankful-glacier-086d82100.6.azurestaticapps.net)

## ✨ Key Features

### 🚀 Online Quiz Sessions
- Real-time multiplayer quiz competitions
- Live leaderboards and score tracking
- Interactive host controls for managing quiz flow
- Session-based joining with unique codes

<details>
<summary>View Screenshots</summary>

#### Session Creation and Joining
![Quiz session information with join code](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_100414_fgaelf.png)
*Quiz session information with join code and URL for participants*

#### Participant Experience
![Participant answer screen](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_101152_l73jc8.png)
*Participants answer questions and receive immediate feedback*

#### Live Standings
![Current standings between questions](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_101207_gachgd.png)
*Live leaderboard showing rankings between questions*

#### Session Summary
![Quiz session summary](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_101503_vyqffj.png)
*End-of-session summary with final results and statistics*
</details>

### 🤖 AI-Powered Quiz Generation
- Automatic quiz creation using LangChain and Google Gemini
- Customizable difficulty levels and question counts
- Topic-based quiz generation across all categories
- Optional explanations for educational purposes

<details>
<summary>View Screenshots</summary>

#### AI Quiz Generator
![AI-powered quiz generation](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_102031_njjo3i.png)
*Generate complete quizzes with customizable settings using AI*

#### AI-Generated Questions Review
![Quiz creation form with AI-generated questions](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745208297/Screenshot_2025-04-21_110438_v12qns.png)
*Review and edit AI-generated questions before publishing your quiz*
</details>

### 📝 Quiz Taking Experience
- Distraction-free quiz taking interface
- Time-limited assessments with countdown timer
- Comprehensive scoring and performance analytics
- Detailed results with answer explanations
- Flexible modes: exam mode or interactive sessions

<details>
<summary>View Screenshots</summary>

#### Taking a Quiz
![Taking a quiz in exam mode](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_101706_lkr0cu.png)
*Focused quiz-taking interface with question navigation*

#### Quiz Results
![Quiz results page](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_101733_szgia6.png)
*Comprehensive results showing score, answers, and explanations*
</details>

### 🗂️ Quiz Content & Discovery
- 20+ pre-defined categories spanning academic, professional, and entertainment topics
- Modern, responsive UI for seamless browsing and filtering
- Custom tagging system for enhanced searchability
- Trending and popular quiz recommendations
- Personal quiz library for saved content

<details>
<summary>View Screenshots</summary>

#### Category Selection
![Category selection interface](https://res.cloudinary.com/dqnnkfprw/image/upload/v1745206804/Screenshot_2025-04-21_103544_yzomii.png)
*Wide variety of categories covering academic, professional, and entertainment topics*
</details>

## 🛠️ Technology Stack

### Backend
- ASP.NET Core 8.0 with C#
- Entity Framework Core
- PostgreSQL database
- Hangfire for persistent background jobs. [Background jobs guide](docs/backend-development.md#background-jobs)
- SignalR for real-time communication
- JWT authentication

### AI Service
- Python with FastAPI
- LangChain for AI integration
- Google Gemini for content generation

### Frontend
- React.js with TypeScript
- Tailwind CSS for styling
- Azure Static Web Apps for hosting

## 📦 Local Development

The whole stack runs in Docker and works offline: no cloud services, and no .NET SDK, Node.js or secrets on your machine. Only Docker (with Compose v2) is required.

```bash
docker compose up -d
```

| Service | URL | Notes |
|---|---|---|
| Frontend (`web`) | http://localhost:3000 | Vite dev server with hot reload |
| API (`api`) | http://localhost:5118 | `dotnet watch` with hot reload; Swagger at `/swagger` |
| Database (`db`) | `127.0.0.1:5433` | PostgreSQL 16, user/password `quizmate` / `quizmate_dev` |
| Redis (`redis`) | `127.0.0.1:6379` | Redis 7: realtime connection store, distributed cache and SignalR backplane; keys start with `quizmate:dev:` |
| Object storage (`minio`) | http://localhost:9000 (S3 API), http://localhost:9001 (console) | MinIO, user/password `quizmate` / `quizmate_dev`; bucket `quizmate` is created on API startup |
| AI service (`ai`) | internal only | Offline mock of `quizmate-ai-service` ([dev/mock-ai-service](dev/mock-ai-service/server.py)) returning placeholder questions |

How it stays local:
- Source code is mounted into the containers. Build output, NuGet packages, `node_modules`, the database and uploaded images live in Docker volumes.
- Images go to MinIO (`ImageStorage__Provider=S3`) instead of Cloudinary and are served from `http://localhost:9000/quizmate/...`. The official `minio/minio` image is no longer published, so the stack uses [Chainguard's MinIO image](https://images.chainguard.dev/directory/image/minio/overview).
- All credentials in [docker-compose.yml](docker-compose.yml) are local-only development values. The API refuses to start with the dev JWT key outside Development.

The first start restores NuGet and npm packages and takes a few minutes. After the API applies its migrations, Compose seeds the local test accounts `admin`, `user`, `student`, `teacher`, and `parent`. Sign in with the username or `<username>@quizmate.test`. Each new fixture uses `Quizmate1!` as its initial password. Later starts preserve existing accounts and their passwords.

Useful commands:

```bash
docker compose logs -f api        # follow API logs
docker compose restart api        # restart after changes hot reload cannot apply
docker compose down               # stop (data is kept)
docker compose down -v            # stop and wipe database, images and caches
```

To give a local account admin rights, register in the app, then:

```bash
docker exec -i quizmate-db psql -U quizmate -d quizmate_dev -c \
  "INSERT INTO \"AspNetUserRoles\" (\"UserId\", \"RoleId\")
   SELECT u.\"Id\", r.\"Id\" FROM \"AspNetUsers\" u, \"AspNetRoles\" r
   WHERE u.\"Email\" = 'you@example.com' AND r.\"Name\" = 'Admin';"
```

### Backend integration tests

`backend/QuizMate.IntegrationTests` runs the real API (middleware, EF Core, Identity, SignalR) against throwaway PostgreSQL and Redis containers (Testcontainers); only image storage and the AI service are faked. It needs Docker and the .NET 8 SDK, or run it inside the SDK image:

```bash
docker run --rm --network host -v /var/run/docker.sock:/var/run/docker.sock -v "$PWD/backend":/src:ro \
  mcr.microsoft.com/dotnet/sdk:8.0 sh -c 'cp -r /src /work && cd /work/QuizMate.IntegrationTests && dotnet test'
```

`backend/QuizMate.ArchitectureTests` checks the layering rules of [the refactor plan](docs/backend-refactor-plan.md) by reflection (project references, controllers and hubs injecting only dispatchers, one handler per command/query); it needs no Docker.

Tests named `*_KnownIssue` / `*_KnownGap` assert today's (wrong) behaviour on purpose; flip them when the bug is fixed. Backend CI runs the suite on pull requests that touch backend inputs and before every API release. The `backend-test-results` artifact contains the TRX reports.

To work on the real AI service instead of the mock, run [quizmate-ai-service](https://github.com/tdnhat/quizmate-ai-service) and point `QuizAiService__BaseUrl` in `docker-compose.yml` at it.

## 🚀 Deployment

### GitHub Actions

Workflow filenames and job IDs use kebab-case. Workflow names identify the component, and job names describe the action shown in GitHub Checks.

| Workflow | Pull requests | Production |
| --- | --- | --- |
| [Backend CI/CD](.github/workflows/backend-ci-cd.yml) | Reports `Backend checks` on every PR. Runs tests and builds the API image when backend inputs change. | Releases from `main` after backend checks, packaging and database migration |
| [Frontend CI/CD](.github/workflows/frontend-ci-cd.yml) | Type-check and build PRs targeting `main`. Same-repository PRs can deploy a preview, which is removed on close. Fork and Dependabot PRs run build checks only. | Builds on Node.js 22 and deploys the resulting artifact from `main` |

[Production release](.github/workflows/production-release.yml) runs on pushes to `main` and releases only components whose inputs changed. When both components change, the frontend waits for the API deployment and its smoke checks to pass. A failed API release stops the frontend from deploying in that run.

Use **Run workflow** in **Production release** on `main` to release both components manually. Running **Backend CI/CD** or **Frontend CI/CD** manually runs checks only.

If `main` requires status checks, use `Backend checks` and `Build frontend` from GitHub Actions. Both checks also run for merge-queue commits. The backend check passes for PRs with no backend changes and reports failures from backend change detection, tests or the image build.

### Production API image

Build the [.NET 8 API image](backend/QuizMate.Api/Dockerfile) from the repository root using the root [build context rules](.dockerignore).

```bash
docker build --file backend/QuizMate.Api/Dockerfile --tag quizmate-api:local .
docker run --rm --env-file /path/to/quizmate.env -p 127.0.0.1:8080:8080 quizmate-api:local
```

Provide the production settings below through the container environment and use service addresses reachable from the container. Apply the EF migrations bundle to the target database before starting the image. The image disables startup migrations by default.

The backend workflow builds the image after the backend tests pass. Runs on `main` publish `ghcr.io/tdnhat/quizmate-api:sha-<commit>` to GitHub Container Registry. Set up the Azure target and enable the [container release flow](docs/container-deployment.md) to deploy the published digest after applying database migrations. With the container target unset, production deploys the .NET publish artifact.

### Production configuration

Secrets are never stored in `appsettings.json`. Set them as App Service settings (environment variables), using `__` instead of `:`:
`ConnectionStrings__DefaultConnection`, `RedisSettings__ConnectionString` (a StackExchange.Redis configuration string such as `host:6380,password=...,ssl=true`), `QuizAiService__ApiKey` and `QuizAiService__SecretKey` (shared with the AI service, which must verify the signature), `JWT__SigningKey` (at least 64 bytes), `Cloudinary__ApiKey`, `Cloudinary__ApiSecret`.
The API refuses to start if any of them is missing.

To use an S3-compatible store (AWS S3, Cloudflare R2, MinIO, ...) instead of Cloudinary, set `ImageStorage__Provider=S3` and
`S3__ServiceUrl`, `S3__Bucket`, `S3__PublicBaseUrl`, `S3__AccessKey`, `S3__SecretKey` (optionally `S3__Region`). The bucket must allow public reads of its objects.

### Database migrations

Production migrations run through GitHub Actions. Both package and container deployments require the `QUIZMATE_DB_CONNECTION_STRING` secret from the `Production` GitHub environment or repository settings and wait for the EF migrations bundle to succeed. The GitHub-hosted runner must be able to reach PostgreSQL.

Before the first V2 release, confirm that the CI secret and Azure `ConnectionStrings__DefaultConnection` point to the same database and that it is empty or has compatible V2 migration history. A V1 database needs a separate cutover before applying the V2 baseline.

The API skips startup migrations in `Production`. Development, Docker Compose and the integration test host opt in through `Database:MigrateOnStartup` (`Database__MigrateOnStartup` as an environment variable).

Add a migration with the EF Core 8 tools (`dotnet tool install -g dotnet-ef --version 8.0.*`):

```bash
dotnet ef migrations add <Name> --project backend/QuizMate.Infrastructure --startup-project backend/QuizMate.Infrastructure
```

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
---

Made with ❤️ by [Nhat Truong](https://github.com/tdnhat)
