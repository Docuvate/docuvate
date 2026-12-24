#!/usr/bin/env bash
# Pre-pull Docker Hub *library* bases used in service Dockerfiles (ECR mirror).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
exec bash scripts/ci/docker-pull-with-retry.sh \
  node:24.24.0-alpine \
  nginx:alpine \
  python:3.12.15-slim \
  golang:1.26.12-bookworm@sha256:3b99e9aac875be108f84977411858dff8155b1ee26f154a4c025139f7b3353ff \
  alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
