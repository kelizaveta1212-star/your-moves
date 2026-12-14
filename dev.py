"""Локальный запуск: python dev.py → http://localhost:8000 (API + фронтенд)."""
import os

import uvicorn
from fastapi.responses import FileResponse

from api.index import app

PUBLIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")


@app.get("/{path:path}", include_in_schema=False)
def spa(path: str):
    file = os.path.normpath(os.path.join(PUBLIC, path))
    if file.startswith(PUBLIC) and os.path.isfile(file):
        return FileResponse(file)
    return FileResponse(os.path.join(PUBLIC, "index.html"))


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
