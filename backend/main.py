from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from routers.convert import router as convert_router
from routers.ai import router as ai_router
from config import settings

app = FastAPI(title="PDF to Image Converter", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(convert_router)
app.include_router(ai_router)

# Serve thumbnail images at /thumbnails/{job_id}/{pdf_index}/page_XXXX.jpg
app.mount("/thumbnails", StaticFiles(directory=str(settings.thumbnail_dir)), name="thumbnails")

# Serve built React frontend (production — present when running via Docker)
_frontend = Path(__file__).parent / "static"
if _frontend.exists():
    app.mount("/assets", StaticFiles(directory=str(_frontend / "assets")), name="frontend-assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        return FileResponse(str(_frontend / "index.html"))
