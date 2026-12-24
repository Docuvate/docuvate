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
  alpine:3.20@sha256:d9e853e87e55526f6b2917df91a2115c36dd7c696a35be12163d44e6e2a4b6bc
