# Chart Review

A single-reviewer prototype with six synthetic charts. Filter the queue by status, read the encounter note, and confirm, replace, or remove highlighted suspect ICD-10-CM codes. Replacement options come from a curated lookup searchable by code or description. A saved decision moves a pending chart to In Review. Approval requires a decision on every suspect code. Approved charts remain visible and read-only.

## Run locally

From this directory, with Python 3.10+ and Node.js 20+:

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 3000
```

Open http://127.0.0.1:3000. FastAPI serves the compiled React app and the API from the same origin. Review decisions are persisted in `data/charts.json` after the first write. The JSON file represents a collection of chart documents and is intended for a single server process. To start with fresh synthetic charts, stop the server and move that file aside. The code lookup contains only codes selected for the demo. The reviewer interprets the encounter note.

## Automated tests

```sh
(cd frontend && npx playwright install chromium)
./test.sh
```

Set `CHROMIUM_PATH` to use an installed Chromium executable. The harness runs API tests, checks the TypeScript build, then runs a Playwright workflow against a separate test server on port 3101. Both suites use temporary stores.
