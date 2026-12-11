# QuizMate API container deployment

The [backend workflow](../.github/workflows/backend-ci-cd.yml) tests the commit, publishes its .NET 8 image to GHCR and builds an EF Core migration bundle. With the container target configured, it checks the Azure target, applies the bundle, deploys the image by its digest, and verifies the running Git revision and the database-backed curriculum endpoint. Production releases run serially from `main`.

## Set up the target

1. Use a Linux Azure App Service web app in the `sitecontainers` configuration. In Deployment Center, configure a main container named `quizmate-api` listening on port `8080`. Use the Dockerfile entrypoint and enable HTTPS Only. The first successful GitHub Actions run on `main` publishes the image and shows its digest in the job summary.
2. Configure the main container to pull from `ghcr.io`. For a private image, use the GitHub username and a classic PAT with `read:packages` and access to the package. Store the credential in the Azure container configuration. Set the API's [production app settings](../README.md#production-configuration) on the web app. The API skips startup migrations in `Production`. Leave `QUIZMATE_REVISION` supplied by the image.
3. Give the existing GitHub Actions Azure federated identity permission to read the target app and update its main container. Set the required `QUIZMATE_DB_CONNECTION_STRING` secret to the database used by `ConnectionStrings__DefaultConnection` on Azure. The Actions runner must be able to reach PostgreSQL. Verify that the database is empty or has compatible V2 migration history before the first release.
4. Add the GitHub Actions repository variables `QUIZMATE_CONTAINER_RESOURCE_GROUP` and `QUIZMATE_CONTAINER_APP_NAME` for the target. Setting the app name activates container deployment on the next run from `main`. Keep the app name unset while preparing the target so releases continue to use the package deployment.

See [Azure sidecar configuration](https://learn.microsoft.com/en-us/azure/app-service/configure-sidecar) and [GHCR authentication](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

## Verify a release

Push backend changes to `main` or run [Production release](../.github/workflows/production-release.yml) manually on `main`. In Actions, confirm that **Migrate production database** and **Deploy API container to production** succeed. The deploy job checks `/health/ready` for the expected revision and `GET /api/curriculums` for a JSON array. Record the Git SHA and GHCR digest from the job summaries.

If the target has a new hostname, verify the container first. Set the GitHub repository variable `QUIZMATE_API_URL` to its HTTPS base URL and manually run [Production release](../.github/workflows/production-release.yml) on `main` to deploy the API and then the frontend with the new URL. Exercise sign-in and a SignalR session through the frontend after switching the URL. The frontend uses the original Azure URL when this variable is unset.

For a failed release, check the failing Actions job and Azure container logs. To roll back the API, redeploy a previously verified image digest only if it supports the current database schema. For schema changes that break existing clients, use the maintenance and recovery steps in the [refactor plan](backend-refactor-plan.md#phase-4-migrate-entity-ids-to-auto-incrementing-integers).
