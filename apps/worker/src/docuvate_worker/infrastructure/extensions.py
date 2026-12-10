# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Optional worker extensions, installed as Python packages next to the worker.

An extension declares an entry point in the ``docuvate.worker`` group whose target is a
callable taking the FastAPI app, for example to add routers::

    [project.entry-points."docuvate.worker"]
    chat = "docuvate_ee_worker.chat:register"

Every installed extension is loaded unless ``DOCUVATE_WORKER_EXTENSIONS`` selects a
comma-separated subset by entry point name. A failing or missing extension stops startup,
so a worker never runs silently without an expected extension.
"""

from __future__ import annotations

import os
from collections.abc import Iterable, Mapping
from importlib.metadata import EntryPoint, entry_points

from fastapi import FastAPI

ENTRY_POINT_GROUP = "docuvate.worker"
SELECT_VARIABLE = "DOCUVATE_WORKER_EXTENSIONS"


def _selected_names(env: Mapping[str, str]) -> list[str]:
    raw = env.get(SELECT_VARIABLE, "")
    return [name.strip() for name in raw.split(",") if name.strip()]


def load_worker_extensions(
    app: FastAPI,
    *,
    env: Mapping[str, str] | None = None,
    available: Iterable[EntryPoint] | None = None,
) -> list[str]:
    """Register installed extensions on ``app`` and return their entry point names."""
    environment = os.environ if env is None else env
    points = {
        point.name: point
        for point in (entry_points(group=ENTRY_POINT_GROUP) if available is None else available)
    }
    selected = _selected_names(environment)
    missing = [name for name in selected if name not in points]
    if missing:
        msg = f"{SELECT_VARIABLE} names extensions that are not installed: {', '.join(missing)}"
        raise RuntimeError(msg)

    names = selected or sorted(points)
    for name in names:
        register = points[name].load()
        if not callable(register):
            msg = f"Worker extension {name!r} does not point to a callable."
            raise TypeError(msg)
        register(app)
    return names
