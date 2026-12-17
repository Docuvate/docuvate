# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

import os

from fastapi import FastAPI
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

from docuvate_worker.infrastructure.extensions import load_worker_extensions
from docuvate_worker.infrastructure.extract_memory.input_limits import apply_image_pixel_limit
from docuvate_worker.infrastructure.hardware_capabilities import detect_hardware_capabilities
from docuvate_worker.infrastructure.observability import init_error_reporting, install_metrics
from docuvate_worker.infrastructure.onnx_runtime_env import configure_onnx_runtime_env
from docuvate_worker.infrastructure.otel import init_otel
from docuvate_worker.infrastructure.worker_shutdown_audit import install_worker_shutdown_audit
from docuvate_worker.presentation.routes import router

configure_onnx_runtime_env()
apply_image_pixel_limit()
init_otel("docuvate-worker")
init_error_reporting("docuvate-worker")
detect_hardware_capabilities()
install_worker_shutdown_audit()

app = FastAPI(title="Docuvate Worker", version="0.1.0")
install_metrics(app)
app.include_router(router)
load_worker_extensions(app)

if os.environ.get("OTEL_SDK_DISABLED", "").lower() != "true":
    FastAPIInstrumentor.instrument_app(app)
