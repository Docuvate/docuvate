import pytest
from fastapi import HTTPException

from docuvate_worker.presentation.routes import _require_worker_secret


def test_accepts_configured_secret(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WORKER_SECRET", "s3cret-value")
    _require_worker_secret("s3cret-value")


@pytest.mark.parametrize("header", [None, "", "s3cret-valuE", "s3cret-value-longer"])
def test_rejects_wrong_or_missing_secret(
    monkeypatch: pytest.MonkeyPatch, header: str | None
) -> None:
    monkeypatch.setenv("WORKER_SECRET", "s3cret-value")
    with pytest.raises(HTTPException) as exc:
        _require_worker_secret(header)
    assert exc.value.status_code == 401


def test_blank_env_falls_back_to_dev_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WORKER_SECRET", "  ")
    _require_worker_secret("worker-shared-secret")
