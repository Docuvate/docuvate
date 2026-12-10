# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Worker extension entry points (docuvate.worker group)."""

from __future__ import annotations

import sys
import types
from collections.abc import Iterator
from importlib.metadata import EntryPoint

import pytest
from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient

from docuvate_worker.infrastructure.extensions import ENTRY_POINT_GROUP, load_worker_extensions

MODULE = "docuvate_worker_extension_fixture"


def _register_ping(app: FastAPI) -> None:
    router = APIRouter()

    @router.get("/v1/extension-fixture/ping")
    def ping() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(router)


@pytest.fixture(autouse=True)
def fixture_module() -> Iterator[None]:
    module = types.ModuleType(MODULE)
    module.__dict__["register_ping"] = _register_ping
    module.__dict__["not_callable"] = 42
    sys.modules[MODULE] = module
    yield
    del sys.modules[MODULE]


def _point(name: str, attr: str) -> EntryPoint:
    return EntryPoint(name=name, value=f"{MODULE}:{attr}", group=ENTRY_POINT_GROUP)


def test_no_installed_extensions_is_a_no_op() -> None:
    app = FastAPI()
    assert load_worker_extensions(app, env={}, available=[]) == []


def test_installed_extension_registers_its_routes() -> None:
    app = FastAPI()
    names = load_worker_extensions(app, env={}, available=[_point("ping", "register_ping")])
    assert names == ["ping"]
    response = TestClient(app).get("/v1/extension-fixture/ping")
    assert response.json() == {"status": "ok"}


def test_selection_loads_only_named_extensions() -> None:
    app = FastAPI()
    available = [_point("ping", "register_ping"), _point("broken", "not_callable")]
    names = load_worker_extensions(
        app, env={"DOCUVATE_WORKER_EXTENSIONS": " ping "}, available=available
    )
    assert names == ["ping"]


def test_missing_selected_extension_stops_startup() -> None:
    with pytest.raises(RuntimeError, match="not installed: chat"):
        load_worker_extensions(FastAPI(), env={"DOCUVATE_WORKER_EXTENSIONS": "chat"}, available=[])


def test_non_callable_entry_point_stops_startup() -> None:
    with pytest.raises(TypeError, match="'broken'"):
        load_worker_extensions(FastAPI(), env={}, available=[_point("broken", "not_callable")])
