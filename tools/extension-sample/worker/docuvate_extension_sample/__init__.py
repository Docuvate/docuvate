# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Sample worker extension: adds one route to the worker app."""

from fastapi import APIRouter, FastAPI

router = APIRouter()


@router.get("/v1/extension-sample/ping")
def ping() -> dict[str, str]:
    return {"extension": "sample"}


def register(app: FastAPI) -> None:
    app.include_router(router)
