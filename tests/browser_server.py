from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn

from backend.main import create_app

if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        uvicorn.run(create_app(Path(directory) / "charts.json"), host="127.0.0.1", port=3101)
