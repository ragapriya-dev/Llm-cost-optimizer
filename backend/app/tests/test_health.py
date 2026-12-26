"""Phase 1 backend foundation tests: health check, CORS headers, and error envelope."""

from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_returns_ok_and_metadata():
    client = TestClient(app)
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "meterline-api"
    assert "version" in body
    assert "catalog_verification_date" in body
    assert "integrations" in body
    # Ensure no secrets are ever leaked in health output
    serialized = str(body).lower()
    assert "sk-" not in serialized
    assert "service_role" not in serialized


def test_standardized_404_error_envelope():
    client = TestClient(app)
    res = client.get("/api/does-not-exist")
    assert res.status_code == 404
    body = res.json()
    assert body["status_code"] == 404
    assert body["error"] == "http_error"
    assert "detail" in body


def test_standardized_422_validation_error_envelope():
    client = TestClient(app)
    res = client.post("/api/optimize", json={"workloads": []})
    assert res.status_code == 422
    body = res.json()
    assert body["status_code"] == 422
    assert body["error"] == "validation_error"
    assert "detail" in body


def test_security_headers_present():
    client = TestClient(app)
    res = client.get("/api/health")
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


def test_cors_allows_configured_local_origin():
    client = TestClient(app)
    res = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
