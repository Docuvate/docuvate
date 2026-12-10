#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
#
# Proves that every extension hook works with an extension that lives outside the core apps:
# API modules, extension migrations, web slots and worker entry points.
# DATABASE_URL (empty database, or one migrated by this script before) enables the
# migration part; without it that part is skipped with a notice.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
SAMPLE="$ROOT/tools/extension-sample"
cd "$ROOT"

echo "== build core packages, API and sample"
pnpm --filter @docuvate/contracts build >/dev/null
pnpm --filter @docuvate/otel build >/dev/null
pnpm --filter @docuvate/api build
pnpm --filter @docuvate/extension-sample build

echo "== sample compiles against @docuvate/api/extension and @docuvate/web/extension"
pnpm --filter @docuvate/extension-sample typecheck

echo "== API: extension host loads the sample module"
node "$SAMPLE/scripts/check-api.cjs"

if [[ -n "${DATABASE_URL:-}" ]]; then
  echo "== migrations: core then extension, readiness, extension revert"
  export DOCUVATE_EXTENSION_PATH="$SAMPLE/api/dist/index.js"
  EXT_DS="$ROOT/apps/api/dist/shared/infrastructure/database/extension-data-source.js"
  PENDING="$ROOT/apps/api/dist/shared/infrastructure/database/list-pending-database-migrations.js"
  pending() {
    node -e "require('$PENDING').listPendingDatabaseMigrationNames().then((n) => console.log(n.join(',')))"
  }
  table_exists() {
    psql "$DATABASE_URL" -tAc "SELECT to_regclass('public.extension_sample_notes') IS NOT NULL" | tr -d '[:space:]'
  }

  bash scripts/db/typeorm-cli.sh migrate
  [[ "$(table_exists)" == "t" ]] || { echo "extension table missing after migrate" >&2; exit 1; }
  [[ -z "$(pending)" ]] || { echo "pending after migrate: $(pending)" >&2; exit 1; }

  TYPEORM_DATA_SOURCE="$EXT_DS" bash scripts/db/typeorm-cli.sh revert
  [[ "$(table_exists)" == "f" ]] || { echo "extension table left after revert" >&2; exit 1; }
  [[ "$(pending)" == "SampleNotes20261210120000" ]] || {
    echo "readiness misses the reverted extension migration: '$(pending)'" >&2
    exit 1
  }

  bash scripts/db/typeorm-cli.sh migrate
  [[ "$(table_exists)" == "t" ]] || { echo "extension table missing after re-migrate" >&2; exit 1; }
  unset DOCUVATE_EXTENSION_PATH
else
  echo "== migrations: skipped (DATABASE_URL is not set)"
fi

echo "== worker: entry point registers the sample router"
VENV="${DOCUVATE_EXTENSION_SAMPLE_VENV:-$(mktemp -d)/venv}"
uv venv -q "$VENV" --python 3.12 --allow-existing
uv pip install -q --python "$VENV/bin/python" "fastapi>=0.115.0" httpx "$SAMPLE/worker"
PYTHONPATH="$ROOT/apps/worker/src" "$VENV/bin/python" - <<'PY'
from fastapi import FastAPI
from fastapi.testclient import TestClient

from docuvate_worker.infrastructure.extensions import load_worker_extensions

app = FastAPI()
assert load_worker_extensions(app, env={}) == ["sample"]
assert TestClient(app).get("/v1/extension-sample/ping").json() == {"extension": "sample"}
print("extension sample (worker): entry point loaded")
PY

echo "== web: bundle with the sample extension"
DOCUVATE_WEB_EXTENSION="$SAMPLE/web/index.tsx" pnpm --filter @docuvate/web build
if ! grep -q "extensionSample" "$ROOT"/apps/web/dist/assets/*.js; then
  echo "sample extension is missing from the web bundle" >&2
  exit 1
fi
echo "extension sample (web): built into the bundle"

echo "Extension sample check OK"
