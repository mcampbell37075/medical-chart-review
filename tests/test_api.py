import pytest
from fastapi.testclient import TestClient

from backend.main import create_app


@pytest.fixture
def client(tmp_path):
    return TestClient(create_app(tmp_path / "charts.json"))


def test_queue_and_lookup(client):
    charts = client.get("/api/charts").json()
    assert {c["status"] for c in charts} == {"pending", "in_review", "approved"}
    assert {c["reviewer"] for c in charts} == {"Alex Morgan"}
    assert sum(c["suspect"] for c in charts[0]["codes"]) == 2
    catalog = {c["code"] for c in client.get("/api/codes").json()}
    assert "E11.9" in catalog
    assert "N18.3" not in catalog


def test_approve_and_persist(tmp_path):
    path = tmp_path / "charts.json"
    client = TestClient(create_app(path))
    base = "/api/charts/CH-1042"
    assert client.post(base + "/approve").status_code == 409
    response = client.put(base + "/codes/E11.65", json={"action": "replace", "replacement": "E11.9"})
    assert response.status_code == 200
    assert response.json()["status"] == "in_review"
    assert client.post(base + "/approve").status_code == 409
    assert client.put(base + "/codes/N18.3", json={"action": "remove"}).status_code == 200
    assert client.post(base + "/approve").json()["status"] == "approved"
    assert client.post(base + "/approve").status_code == 200
    assert client.put(base + "/codes/N18.3", json={"action": "confirm"}).status_code == 409
    restarted = TestClient(create_app(path))
    saved = restarted.get("/api/charts").json()[0]
    assert saved["status"] == "approved"
    assert [(c["decision"], c["replacement"]) for c in saved["codes"] if c["suspect"]] == [
        ("replace", "E11.9"), ("remove", None)
    ]


@pytest.mark.parametrize("replacement", [None, "ZZ.123", "E11.65", "N18.3"])
def test_reject_invalid_replacement(client, replacement):
    response = client.put("/api/charts/CH-1042/codes/E11.65", json={"action": "replace", "replacement": replacement})
    assert response.status_code == 422
    assert client.get("/api/charts").json()[0]["status"] == "pending"


def test_confirm_and_protect_regular_codes(client):
    assert client.put("/api/charts/CH-1042/codes/I10", json={"action": "remove"}).status_code == 404
    response = client.put("/api/charts/CH-1044/codes/I10", json={"action": "confirm"})
    assert response.json()["codes"][0]["decision"] == "confirm"
    assert client.post("/api/charts/CH-1044/approve").status_code == 200
    assert client.post("/api/charts/missing/approve").status_code == 404
