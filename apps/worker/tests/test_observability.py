# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sentry_sdk.types import Event

from docuvate_worker.infrastructure.observability import _scrub, install_metrics


def test_metrics_record_route_templates_not_paths() -> None:
    app = FastAPI()
    install_metrics(app)

    @app.get("/items/{item_id}")
    def item(item_id: str) -> dict[str, str]:  # pyright: ignore[reportUnusedFunction]
        return {"id": item_id}

    client = TestClient(app)
    assert client.get("/items/secret-123").status_code == 200
    body = client.get("/metrics").text
    assert 'route="/items/{item_id}"' in body
    assert "secret-123" not in body


def test_scrub_drops_bodies_query_and_user() -> None:
    event: Event = {
        "request": {
            "method": "POST",
            "url": "http://w/extract?x=1",
            "data": "Rechnung 123",
            "cookies": "a",
        },
        "user": {"email": "a@b.de"},
    }
    out = _scrub(event, {})
    assert out["request"] == {"method": "POST", "url": "http://w/extract"}
    assert "user" not in out
