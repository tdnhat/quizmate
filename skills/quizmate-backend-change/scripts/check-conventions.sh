#!/usr/bin/env bash
set -euo pipefail

# Lightweight static convention audit for QuizMate backend changes (no build required).
# Run from the repository root: ./skills/quizmate-backend-change/scripts/check-conventions.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"

if [ ! -d "$BACKEND_DIR" ]; then
    echo "[ERROR] backend directory not found at $BACKEND_DIR" >&2
    exit 1
fi

failures=0

check_absent() {
    local label="$1"
    local pattern="$2"
    shift 2
    local matches
    matches=$(grep -rnE "$pattern" "$@" --exclude-dir=bin --exclude-dir=obj 2>/dev/null \
        | grep -vE '^[^:]+:[0-9]+:\s*(//|///|\*)' || true)
    if [ -n "$matches" ]; then
        echo "[FAIL] $label"
        echo "$matches"
        failures=$((failures + 1))
    else
        echo "[PASS] $label"
    fi
}

check_absent \
    "No DateTime.UtcNow in Domain or Application (use TimeProvider)" \
    "DateTime\.UtcNow" \
    "$BACKEND_DIR/QuizMate.Domain" \
    "$BACKEND_DIR/QuizMate.Application"

check_absent \
    "No IFormFile in Application (use FileUpload)" \
    "\bIFormFile\b" \
    "$BACKEND_DIR/QuizMate.Application"

check_absent \
    "No [Table] attributes on Domain entities" \
    "\[Table\(" \
    "$BACKEND_DIR/QuizMate.Domain"

check_absent \
    "Interfaces extending IFeatureService must be internal (not public)" \
    "public\s+interface\s+\S+\s*:\s*.*IFeatureService" \
    "$BACKEND_DIR/QuizMate.Application"

# QueryServices and PermissionCheckers must never inject IUnitOfWork
uow_offenders=$(find "$BACKEND_DIR/QuizMate.Application" -type f \( -name "*QueryService.cs" -o -name "*PermissionChecker.cs" \) \
    -exec grep -rn "\bIUnitOfWork\b" {} + 2>/dev/null \
    | grep -vE '^[^:]+:[0-9]+:\s*(//|///|\*)' || true)
if [ -n "$uow_offenders" ]; then
    echo "[FAIL] QueryServices and PermissionCheckers must not depend on IUnitOfWork"
    echo "$uow_offenders"
    failures=$((failures + 1))
else
    echo "[PASS] No IUnitOfWork in QueryServices or PermissionCheckers"
fi

# Entities under */Entities/*.cs must remain unsealed
sealed_entities=$(find "$BACKEND_DIR/QuizMate.Domain" -path "*/Entities/*.cs" -type f \
    -exec grep -rnE "\bsealed\s+class\b" {} + 2>/dev/null || true)
if [ -n "$sealed_entities" ]; then
    echo "[FAIL] Domain entity classes must not be sealed (lazy-loading proxies)"
    echo "$sealed_entities"
    failures=$((failures + 1))
else
    echo "[PASS] No sealed entity classes in Domain/*/Entities"
fi

# Check ExecuteTransactionAsync named cancellationToken and Migration Designer imports via python3 if available
if command -v python3 >/dev/null 2>&1; then
    py_issues=$(python3 - "$BACKEND_DIR" <<'PY'
import glob, os, re, sys

backend = sys.argv[1]
issues = []

# 1. ExecuteTransactionAsync should pass cancellationToken: ... as named arg (2nd positional is IsolationLevel)
for root, dirs, files in os.walk(os.path.join(backend, "QuizMate.Application")):
    dirs[:] = [d for d in dirs if d not in ("bin", "obj")]
    for f in files:
        if not f.endswith(".cs"):
            continue
        p = os.path.join(root, f)
        text = open(p, encoding="utf-8").read()
        for m in re.finditer(r"ExecuteTransactionAsync\s*(?:<[^>]+>)?\s*\(([\s\S]*?)\);", text):
            call = m.group(1)
            # Flag if trailing arg is bare identifier (e.g. `, cancellationToken`) without named `cancellationToken:` and no IsolationLevel
            if re.search(r",\s*(cancellationToken|ct|token)\s*$", call) and "IsolationLevel" not in call and "cancellationToken:" not in call:
                line = text.count("\n", 0, m.start()) + 1
                issues.append(f"ExecuteTransactionAsync missing named cancellationToken: in {os.path.relpath(p, backend)}:{line}")

# 2. Migration Designer.cs files must import Microsoft.EntityFrameworkCore.Migrations
for p in sorted(glob.glob(os.path.join(backend, "QuizMate.Infrastructure", "Migrations", "*.Designer.cs"))):
    text = open(p, encoding="utf-8").read()
    if "using Microsoft.EntityFrameworkCore.Migrations;" not in text:
        issues.append(f"Missing 'using Microsoft.EntityFrameworkCore.Migrations;' in {os.path.relpath(p, backend)}")

if issues:
    print("\n".join(issues))
    sys.exit(1)
PY
    ) || {
        echo "[FAIL] Structural migration/transaction checks:"
        echo "$py_issues"
        failures=$((failures + 1))
    }
    if [ -z "${py_issues:-}" ]; then
        echo "[PASS] ExecuteTransactionAsync named cancellationToken and Migration Designer imports"
    fi
fi

if [ "$failures" -gt 0 ]; then
    echo ""
    echo "Convention audit failed with $failures check(s)."
    exit 1
fi

echo ""
echo "All QuizMate static backend convention checks passed."
