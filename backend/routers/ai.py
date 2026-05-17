from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.ai import check_ollama_available, describe_page, match_page_to_query, get_thumbnail_file
from services.queue import get_job

router = APIRouter(prefix="/api/ai", tags=["ai"])

# Default vision model — user can override via query param
DEFAULT_MODEL = "llama3.2-vision"


class DescribeResponse(BaseModel):
    job_id: str
    pdf_index: int
    page_number: int
    description: str
    model: str


class SmartSelectRequest(BaseModel):
    query: str
    model: str = DEFAULT_MODEL


class SmartSelectResponse(BaseModel):
    pdf_index: int
    query: str
    matched_pages: list[int]
    total_pages_checked: int
    model: str


@router.get("/status")
async def ollama_status():
    """Check if Ollama is running and what models are available."""
    result = await check_ollama_available()
    return result


@router.get("/describe/{job_id}/{pdf_index}/{page_number}", response_model=DescribeResponse)
async def describe_page_endpoint(
    job_id: str,
    pdf_index: int,
    page_number: int,
    model: str = DEFAULT_MODEL,
):
    """Describe a single PDF page using a local Ollama vision model."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")

    thumb_path = get_thumbnail_file(job_id, pdf_index, page_number)
    if not thumb_path.exists():
        raise HTTPException(404, f"Thumbnail not found for page {page_number}")

    # Check Ollama is reachable
    status = await check_ollama_available()
    if not status["available"]:
        raise HTTPException(503, "Ollama is not running. Start it with: ollama serve")

    if model not in status["models"]:
        # Suggest closest available vision model
        vision_models = [m for m in status["models"] if any(v in m for v in ["vision", "llava", "moondream", "bakllava"])]
        if vision_models:
            model = vision_models[0]
        else:
            raise HTTPException(
                400,
                f"Model '{model}' not found. Available models: {status['models']}. "
                f"Pull a vision model with: ollama pull llama3.2-vision"
            )

    try:
        description = await describe_page(str(thumb_path), model)
    except Exception as e:
        raise HTTPException(500, f"AI description failed: {str(e)}")

    return DescribeResponse(
        job_id=job_id,
        pdf_index=pdf_index,
        page_number=page_number,
        description=description,
        model=model,
    )


@router.post("/smart-select/{job_id}/{pdf_index}", response_model=SmartSelectResponse)
async def smart_select(job_id: str, pdf_index: int, body: SmartSelectRequest):
    """Check each page thumbnail against a user query and return matching page numbers."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")

    pdfs = job.get("pdfs", [])
    pdf = next((p for p in pdfs if p["pdf_index"] == pdf_index), None)
    if not pdf:
        raise HTTPException(404, f"PDF index {pdf_index} not found in job")

    status = await check_ollama_available()
    if not status["available"]:
        raise HTTPException(503, "Ollama is not running. Start it with: ollama serve")

    model = body.model
    if model not in status["models"]:
        vision_models = [m for m in status["models"] if any(v in m for v in ["vision", "llava", "moondream", "bakllava"])]
        if not vision_models:
            raise HTTPException(400, f"No vision model found. Run: ollama pull llama3.2-vision")
        model = vision_models[0]

    total_pages = pdf["total_pages"]
    matched = []

    for page_number in range(1, total_pages + 1):
        thumb_path = get_thumbnail_file(job_id, pdf_index, page_number)
        if not thumb_path.exists():
            continue
        try:
            is_match = await match_page_to_query(str(thumb_path), body.query, model)
            if is_match:
                matched.append(page_number)
        except Exception:
            continue

    return SmartSelectResponse(
        pdf_index=pdf_index,
        query=body.query,
        matched_pages=matched,
        total_pages_checked=total_pages,
        model=model,
    )
