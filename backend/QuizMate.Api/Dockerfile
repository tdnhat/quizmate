FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
ARG RUNTIME_ID=linux-x64

# Copy project files first so source-only changes can reuse the restore layer.
COPY backend/Directory.Build.props backend/
COPY backend/QuizMate.Api/QuizMate.Api.csproj backend/QuizMate.Api/
COPY backend/QuizMate.Application/QuizMate.Application.csproj backend/QuizMate.Application/
COPY backend/QuizMate.Contracts/QuizMate.Contracts.csproj backend/QuizMate.Contracts/
COPY backend/QuizMate.Domain/QuizMate.Domain.csproj backend/QuizMate.Domain/
COPY backend/QuizMate.Infrastructure/QuizMate.Infrastructure.csproj backend/QuizMate.Infrastructure/
RUN dotnet restore backend/QuizMate.Api/QuizMate.Api.csproj \
    --runtime "$RUNTIME_ID" -p:PublishReadyToRun=true

COPY backend/ backend/
RUN dotnet publish backend/QuizMate.Api/QuizMate.Api.csproj \
    --configuration Release --runtime "$RUNTIME_ID" --self-contained false \
    --no-restore --output /app/publish -p:UseAppHost=false -p:PublishReadyToRun=true

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
ARG QUIZMATE_REVISION=local
ENV ASPNETCORE_HTTP_PORTS=8080 \
    Database__MigrateOnStartup=false \
    QUIZMATE_REVISION=$QUIZMATE_REVISION
EXPOSE 8080

COPY --from=build /app/publish/ ./
USER $APP_UID
ENTRYPOINT ["dotnet", "QuizMate.Api.dll"]
