#!/usr/bin/env bash
# Pre-pull Docker Hub *library* bases used in service Dockerfiles (ECR mirror).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
exec bash scripts/ci/docker-pull-with-retry.sh \
  node:24.22.2-alpine \
  nginx:alpine \
  python:3.12.15-slim \
  golang:1.26.12-bookworm@sha256:3b99e9aac875be108f84977411858dff8155b1ee26f154a4c025139f7b3353ff \
  alpine:3.20@sha256:c64c687cbea9300178b30c95835354e34c4e4febc4badfe27102879de0483b5e
