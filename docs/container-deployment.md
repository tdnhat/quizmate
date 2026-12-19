# Production deployment

Render builds the API from `main` using `backend/QuizMate.Api/Dockerfile` with the repository root as the build context. Keep the health check at `/health/ready`. Render auto-deploy runs independently of GitHub Actions. Use backward-compatible schema changes because the API may start before migrations complete.

[Release](../.github/workflows/release.yml) uses the Production environment secret `QUIZMATE_DB_CONNECTION_STRING` for the backup and EF bundle. Verify that it targets the same database as Render's `ConnectionStrings__DefaultConnection`. Release mode skips tests and relies on merge queue checks. See the [backend workflow](../.github/workflows/backend.yml) for backup, migration and readiness steps. The frontend builds alongside the API release and deploys only after it passes.

Azure Static Web Apps serves the frontend. The repository variable `QUIZMATE_API_URL` defaults to `https://quizmate-ztdq.onrender.com`. Use an HTTPS origin without a path. Vite adds `/api` for REST and `/hubs/websocket` for SignalR. Keep the deployed frontend origin in the API CORS allowlist.

The release verifies readiness, a JSON array from `/api/curriculums` and the CORS response for the production site before deploying the frontend. These checks establish service availability only. Confirm the live commit in Render. With explicit deployment and migration approval after changing the variable, manually run **Release** on `main` to rebuild the site. This also runs the backend migration workflow.

## Pre-migration database backup

Before applying `efbundle`, the `migrate` job runs `pg_dump --format=custom --no-owner --no-privileges` against `QUIZMATE_DB_CONNECTION_STRING`:

- Set the `QUIZMATE_DB_BACKUP_PASSPHRASE` secret to encrypt the dump with AES-256-CBC (`openssl enc -aes-256-cbc -pbkdf2 -salt`) and upload it as the `pre-migration-db-backup` workflow artifact (7-day retention). Without this passphrase, `pg_dump` still validates dumpability, and the plaintext dump is discarded immediately.
- To opt out temporarily (for example, if a managed backup already ran), set the repository variable `QUIZMATE_SKIP_PRE_MIGRATION_BACKUP=true`.
- Restore only with explicit approval on a verified target. The following example drops existing objects.

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -in pre-migration-<sha>.dump.enc -out pre-migration.dump
pg_restore --clean --if-exists --no-owner --no-privileges --dbname "$QUIZMATE_DB_CONNECTION_STRING" pre-migration.dump
```

## Security checks and ReadyToRun

- [Security](../.github/workflows/security.yml) runs on PRs, `main`, merge groups, and weekly on Monday (`02:00 UTC`): Gitleaks secret scanning (configured via [`.gitleaks.toml`](../.gitleaks.toml)), NuGet vulnerable package audit (`dotnet list package --vulnerable`), `npm audit --omit=dev --audit-level=high`, and Trivy Dockerfile config scanning.
- The same workflow builds the API image on `main` and weekly and scans it with Trivy (`CRITICAL,HIGH`, `ignore-unfixed: true`). The scan reports only; it does not fail the run. Pull requests build the image in [Backend](../.github/workflows/backend.yml) without scanning it.
- [Dockerfile](../backend/QuizMate.Api/Dockerfile) publishes with `-p:PublishReadyToRun=true` for `linux-x64` to reduce container cold-start latency.

## Trusted reverse proxy

For a non-loopback reverse proxy, set `ForwardedHeaders__KnownProxies__0` to the immediate proxy IP and use consecutive indices for additional trusted addresses. Keep the one-hop forwarding limit in mind. The proxy must supply the client IP and scheme. Verify that distinct clients reach the API with distinct IPs because failed sign-ins are counted by identifier and IP.
