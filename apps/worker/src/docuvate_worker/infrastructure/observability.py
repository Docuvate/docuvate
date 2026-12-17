# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Prometheus metrics and optional error reporting for the worker.

Metrics carry route templates and status classes only. Error reports (Sentry-compatible, e.g.
GlitchTip) are off unless SENTRY_DSN is set and never include request bodies or local variables,
because both can contain document content.
"""

import os
import time
from collections.abc import Awaitable, Callable

import sentry_sdk
from fastapi import FastAPI, Request, Response
from prometheus_client import Histogram, make_asgi_app
from sentry_sdk.types import Event, Hint

MAX_ROUTE_LABEL_LENGTH = 120

REQUEST_DURATION = Histogram(
    "docuvate_worker_http_request_duration_seconds",
    "Worker HTTP request duration by route template, method and status class.",
    ["method", "route", "status"],
    buckets=(0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60, 120),
)


def _route_template(request: Request) -> str:
    route = request.scope.get("route")
    path = getattr(route, "path", None)
    return path if isinstance(path, str) and len(path) <= MAX_ROUTE_LABEL_LENGTH else "unmatched"


def install_metrics(app: FastAPI) -> None:
    @app.middleware("http")
    async def _record(  # pyright: ignore[reportUnusedFunction]
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        started = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            if request.url.path != "/metrics":
                REQUEST_DURATION.labels(
                    request.method, _route_template(request), f"{status // 100}xx"
                ).observe(time.perf_counter() - started)

    app.mount("/metrics", make_asgi_app())


def _scrub(event: Event, _hint: Hint) -> Event:
    request = event.get("request")
    if isinstance(request, dict):
        url = request.get("url")
        event["request"] = {
            "method": request.get("method"),
            "url": url.split("?")[0] if isinstance(url, str) else None,
        }
    event.pop("user", None)
    return event


def init_error_reporting(service: str) -> bool:
    dsn = os.environ.get("SENTRY_DSN", "").strip()
    if not dsn:
        return False
    sentry_sdk.init(
        dsn=dsn,
        environment=os.environ.get("SENTRY_ENVIRONMENT", "production"),
        release=os.environ.get("DOCUVATE_VERSION") or None,
        server_name=service,
        send_default_pii=False,
        include_local_variables=False,
        max_request_body_size="never",
        traces_sample_rate=0,
        before_send=_scrub,
    )
    return True
