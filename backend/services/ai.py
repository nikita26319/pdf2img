import base64
import httpx
from pathlib import Path
from config import settings

OLLAMA_BASE_URL = "http://localhost:11434"
OLLAMA_TIMEOUT = 120.0  # vision models can be slow


def _image_to_base64(image_path: str) -> str:
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


async def check_ollama_available() -> dict:
    """Check if Ollama is running and return available models."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            resp.raise_for_status()
            models = [m["name"] for m in resp.json().get("models", [])]
            return {"available": True, "models": models}
    except Exception:
        return {"available": False, "models": []}


async def describe_page(image_path: str, model: str) -> str:
    """Send a thumbnail image to Ollama and get a page description."""
    image_b64 = _image_to_base64(image_path)

    prompt = (
        "Look at this PDF page image and describe what's on it in 1-2 short sentences. "
        "Be specific: mention if it has text, tables, charts, images, forms, signatures, etc. "
        "Keep it under 25 words."
    )

    payload = {
        "model": model,
        "prompt": prompt,
        "images": [image_b64],
        "stream": False,
        "options": {"temperature": 0.1},
    }

    async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
        resp = await client.post(f"{OLLAMA_BASE_URL}/api/generate", json=payload)
        resp.raise_for_status()
        return resp.json().get("response", "").strip()


async def match_page_to_query(image_path: str, query: str, model: str) -> bool:
    """Ask Ollama if this page matches the user's query. Returns True/False."""
    image_b64 = _image_to_base64(image_path)

    prompt = (
        f"Look at this PDF page image. The user wants to find: \"{query}\". "
        "Does this page match what the user is looking for? "
        "Reply with only the word YES or NO."
    )

    payload = {
        "model": model,
        "prompt": prompt,
        "images": [image_b64],
        "stream": False,
        "options": {"temperature": 0.0},
    }

    async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
        resp = await client.post(f"{OLLAMA_BASE_URL}/api/generate", json=payload)
        resp.raise_for_status()
        answer = resp.json().get("response", "").strip().upper()
        return answer.startswith("YES")


def get_thumbnail_file(job_id: str, pdf_index: int, page_number: int) -> Path:
    filename = f"page_{page_number:04d}.jpg"
    return settings.thumbnail_dir / job_id / str(pdf_index) / filename
