#!/usr/bin/env bash
# Configure local development secrets for QuizMate.Api via `dotnet user-secrets`.
#
# - Generates a random dev-only JWT signing key (never reuse the production key).
# - Sets Cloudinary credentials: pass your own dev account keys as env vars, or
#   placeholders are used (the API runs, but image upload/delete will fail).
#
# Usage:
#   backend/scripts/setup-dev-secrets.sh
#   CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=... backend/scripts/setup-dev-secrets.sh
#
# Existing values are kept unless FORCE=1 is set.
set -euo pipefail

PROJECT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../QuizMate.Api" && pwd)"

if ! command -v dotnet >/dev/null 2>&1; then
    echo "dotnet SDK not found. Install the .NET 8 SDK first." >&2
    exit 1
fi

existing="$(dotnet user-secrets list --project "$PROJECT" 2>/dev/null || true)"

set_secret() {
    local key="$1" value="$2"
    if [[ "${FORCE:-0}" != "1" ]] && grep -q "^${key} = " <<<"$existing"; then
        echo "  keep  $key (already set)"
        return
    fi
    dotnet user-secrets set "$key" "$value" --project "$PROJECT" >/dev/null
    echo "  set   $key"
}

echo "Configuring user-secrets for $PROJECT"

set_secret "JWT:SigningKey" "$(openssl rand -base64 64 | tr -d '\n')"

if [[ -n "${CLOUDINARY_API_KEY:-}" && -n "${CLOUDINARY_API_SECRET:-}" ]]; then
    set_secret "Cloudinary:ApiKey" "$CLOUDINARY_API_KEY"
    set_secret "Cloudinary:ApiSecret" "$CLOUDINARY_API_SECRET"
    [[ -n "${CLOUDINARY_CLOUD_NAME:-}" ]] && set_secret "Cloudinary:CloudName" "$CLOUDINARY_CLOUD_NAME"
else
    set_secret "Cloudinary:ApiKey" "dev-placeholder"
    set_secret "Cloudinary:ApiSecret" "dev-placeholder"
    echo "  note  Cloudinary uses placeholders: image upload will fail until you set a dev account's keys."
fi

echo "Done. The database connection string comes from appsettings.Development.json (docker compose)."
