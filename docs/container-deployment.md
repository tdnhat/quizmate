# QuizMate API container deployment

The [backend workflow](../.github/workflows/backend-ci-cd.yml) tests the commit, builds and scans its ReadyToRun .NET 8 image with Trivy, publishes the image to GHCR, and builds an EF Core migration bundle. With the container target configured, it verifies the Azure target, takes a pre-migration `pg_dump` backup, applies the migration bundle, deploys the image by its digest, and verifies the running Git revision and the database-backed curriculum endpoint. Production releases run serially from `main`.

## Set up the target

1. Use a Linux Azure App Service web app in the `sitecontainers` configuration. In Deployment Center, configure a main container named `quizmate-api` listening on port `8080`. Use the Dockerfile entrypoint and enable HTTPS Only. The first successful GitHub Actions run on `main` publishes the image and shows its digest in the job summary.
2. Configure the main container to pull from `ghcr.io`. For a private image, use the GitHub username and a classic PAT with `read:packages` and access to the package. Store the credential in the Azure container configuration. Set the API's [production app settings](../README.md#production-configuration) on the web app. The API skips startup migrations in `Production`. Leave `QUIZMATE_REVISION` supplied by the image.
3. Give the existing GitHub Actions Azure federated identity permission to read the target app, update its main container, and swap deployment slots (if using Blue-Green cutover). Set the required `QUIZMATE_DB_CONNECTION_STRING` secret to the database used by `ConnectionStrings__DefaultConnection` on Azure. The Actions runner must be able to reach PostgreSQL. Verify that the database is empty or has compatible V2 migration history before the first release.
4. Add the GitHub Actions repository variables `QUIZMATE_CONTAINER_RESOURCE_GROUP` and `QUIZMATE_CONTAINER_APP_NAME` for the target. Setting the app name activates container deployment on the next run from `main`. Keep the app name unset while preparing the target so releases continue to use the package deployment.
5. **Recommended (Approval gate)**: In GitHub repository settings under **Environments → Production**, enable **Required reviewers** so database migrations and production traffic cutover wait for explicit human approval.

See [Azure sidecar configuration](https://learn.microsoft.com/en-us/azure/app-service/configure-sidecar) and [GHCR authentication](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

## Zero-downtime Blue-Green cutover (Deployment Slots)

To separate starting the new container from switching production traffic:

1. Create an Azure App Service deployment slot (for example, `staging`) with `sitecontainers` and the same `quizmate-api` main container + app settings.
2. Set the GitHub repository variable `QUIZMATE_CONTAINER_STAGING_SLOT` to the slot name (e.g., `staging`) and configure a GitHub `Staging` environment if needed.
3. When `QUIZMATE_CONTAINER_STAGING_SLOT` is set, `main` releases run `deploy-api-staging` (deploying to the staging slot and running `/health/ready` and `/api/curriculums` smoke checks) followed by `switch-api-traffic` (swapping the staging slot into `production` and re-verifying production). Leaving `QUIZMATE_CONTAINER_STAGING_SLOT` unset keeps the direct `deploy-api-container` flow.

## Pre-migration database backup

Before applying `efbundle`, `migrate-database` runs `pg_dump --format=custom --no-owner --no-privileges` against `QUIZMATE_DB_CONNECTION_STRING`:

- Set the `QUIZMATE_DB_BACKUP_PASSPHRASE` secret to encrypt the dump with AES-256-CBC (`openssl enc -aes-256-cbc -pbkdf2 -salt`) and upload it as the `pre-migration-db-backup` workflow artifact (7-day retention). Without this passphrase, `pg_dump` still validates dumpability, and the plaintext dump is discarded immediately.
- To opt out temporarily (for example, if a managed backup already ran), set the repository variable `QUIZMATE_SKIP_PRE_MIGRATION_BACKUP=true`.
- To restore an encrypted artifact:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -in pre-migration-<sha>.dump.enc -out pre-migration.dump
pg_restore --clean --if-exists --no-owner --no-privileges --dbname "$QUIZMATE_DB_CONNECTION_STRING" pre-migration.dump
```

## Security checks and ReadyToRun

- [Security checks](../.github/workflows/security-checks.yml) runs on PRs, `main`, merge groups, and weekly on Monday (`02:00 UTC`): Gitleaks secret scanning (configured via [`.gitleaks.toml`](../.gitleaks.toml)), NuGet vulnerable package audit (`dotnet list package --vulnerable`), `npm audit --omit=dev --audit-level=high`, and Trivy Dockerfile config scanning.
- [Backend CI/CD](../.github/workflows/backend-ci-cd.yml) scans the built API image with Trivy (`CRITICAL,HIGH`, `ignore-unfixed: true`) on PRs and before pushing to GHCR on `main`.
- [Dockerfile](../backend/QuizMate.Api/Dockerfile) publishes with `-p:PublishReadyToRun=true` for `linux-x64` to reduce container cold-start latency.

## Verify a release

Push backend changes to `main` or run [Production release](../.github/workflows/production-release.yml) manually on `main`. In Actions, confirm that **Migrate production database** and **Deploy API container to production** (or **Deploy API container to staging slot** + **Switch traffic to production** when using a staging slot) succeed. The deploy job checks `/health/ready` for the expected revision and `GET /api/curriculums` for a JSON array. Record the Git SHA and GHCR digest from the job summaries.

If the target has a new hostname, verify the container first. Set the GitHub repository variable `QUIZMATE_API_URL` to its HTTPS base URL and manually run [Production release](../.github/workflows/production-release.yml) on `main` to deploy the API and then the frontend with the new URL. Exercise sign-in and a SignalR session through the frontend after switching the URL. The frontend uses the original Azure URL when this variable is unset.

For a failed release, check the failing Actions job and Azure container logs. To roll back the API, swap the slots back (if using a staging slot) or redeploy a previously verified image digest only if it supports the current database schema. For schema changes that break existing clients, use the maintenance and recovery steps in the [refactor plan](backend-refactor-plan.md#phase-4-migrate-entity-ids-to-auto-incrementing-integers).
