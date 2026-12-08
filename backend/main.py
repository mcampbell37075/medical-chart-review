import json
import tempfile
from pathlib import Path
from threading import Lock
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict

from .seed import CODES, seed_charts

ROOT = Path(__file__).resolve().parents[1]


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["confirm", "replace", "remove"]
    replacement: str | None = None


class ChartStore:
    def __init__(self, path: Path):
        self.path = path
        self.lock = Lock()

    def read(self):
        if self.path.exists():
            return json.loads(self.path.read_text())
        return seed_charts()

    def write(self, charts):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode="w", dir=self.path.parent, delete=False) as file:
            temporary = Path(file.name)
            try:
                json.dump(charts, file, indent=2)
                file.close()
                temporary.replace(self.path)
            finally:
                temporary.unlink(missing_ok=True)


def find_chart(charts, chart_id):
    for chart in charts:
        if chart["id"] == chart_id:
            return chart
    raise HTTPException(404, "Chart could not be found.")


def create_app(store_path: Path = ROOT / "data" / "charts.json"):
    app = FastAPI(title="Chart Review API")
    store = ChartStore(store_path)

    @app.get("/api/charts")
    def list_charts():
        return store.read()

    @app.get("/api/codes")
    def list_codes():
        return [{"code": code, "label": label} for code, label in CODES.items() if code != "N18.3"]

    @app.put("/api/charts/{chart_id}/codes/{original_code}")
    def review_code(chart_id: str, original_code: str, decision: Decision):
        with store.lock:
            charts = store.read()
            chart = find_chart(charts, chart_id)
            if chart["status"] == "approved":
                raise HTTPException(409, "Approved charts are read-only.")
            item = next((item for item in chart["codes"] if item["code"] == original_code and item["suspect"]), None)
            if item is None:
                raise HTTPException(404, "Suspect code could not be found.")
            if decision.action == "replace":
                valid_codes = {item["code"] for item in list_codes()}
                if decision.replacement not in valid_codes or decision.replacement == original_code:
                    raise HTTPException(422, "Select a different code from the lookup.")
            elif decision.replacement is not None:
                raise HTTPException(422, "Only a replacement decision accepts a replacement code.")
            item["decision"] = decision.action
            item["replacement"] = decision.replacement
            chart["status"] = "in_review"
            store.write(charts)
            return chart

    @app.post("/api/charts/{chart_id}/approve")
    def approve(chart_id: str):
        with store.lock:
            charts = store.read()
            chart = find_chart(charts, chart_id)
            if any(item["suspect"] and not item["decision"] for item in chart["codes"]):
                raise HTTPException(409, "Resolve every suspect code before approving.")
            if chart["status"] != "approved":
                chart["status"] = "approved"
                store.write(charts)
            return chart

    if (ROOT / "frontend" / "dist").is_dir():
        app.mount("/", StaticFiles(directory=ROOT / "frontend" / "dist", html=True), name="frontend")
    return app


app = create_app()
