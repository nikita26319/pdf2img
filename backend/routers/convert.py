import aiofiles
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from config import settings
from models.schemas import ConvertRequest, JobResponse, JobStatus
from services.queue import create_job, get_job, update_job, run_thumbnail_generation, run_conversion
from services.storage import get_upload_path, get_zip_path

router = APIRouter(prefix="/api", tags=["convert"])


@router.post("/upload", response_model=JobResponse)
async def upload_pdfs(
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(...),
):
    if not files:
        raise HTTPException(400, "No files provided")
    if len(files) > settings.max_files_per_upload:
        raise HTTPException(400, f"Max {settings.max_files_per_upload} files allowed per upload")

    for f in files:
        if not f.filename.lower().endswith(".pdf"):
            raise HTTPException(400, f"'{f.filename}' is not a PDF file")
        if f.size and f.size > settings.max_file_size_mb * 1024 * 1024:
            raise HTTPException(400, f"'{f.filename}' exceeds {settings.max_file_size_mb}MB limit")

    pdf_names = [f.filename for f in files]
    job_id = create_job(pdf_names)

    # Save uploaded files
    upload_dir = get_upload_path(job_id)
    pdf_paths = []
    for f in files:
        dest = upload_dir / f.filename
        content = await f.read()
        async with aiofiles.open(dest, "wb") as out:
            await out.write(content)
        pdf_paths.append(str(dest))

    # Store paths in job for later use
    update_job(job_id, _pdf_paths=pdf_paths, _pdf_names=pdf_names)

    # Generate thumbnails in background
    background_tasks.add_task(run_thumbnail_generation, job_id, pdf_paths, pdf_names)

    job = get_job(job_id)
    return JobResponse(
        job_id=job_id,
        status=JobStatus.UPLOADING,
        progress=0,
        total=len(files),
    )


@router.post("/convert/{job_id}", response_model=JobResponse)
async def convert_pages(
    job_id: str,
    request: ConvertRequest,
    background_tasks: BackgroundTasks,
):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job["status"] not in [JobStatus.READY, JobStatus.DONE]:
        raise HTTPException(400, f"Job is not ready for conversion (status: {job['status']})")

    if not request.selections or all(len(s.page_numbers) == 0 for s in request.selections):
        raise HTTPException(400, "No pages selected")

    pdf_paths = job.get("_pdf_paths", [])
    pdf_names = job.get("_pdf_names", [])

    req_dict = {
        "selections": [{"pdf_index": s.pdf_index, "page_numbers": s.page_numbers} for s in request.selections],
        "dpi": min(request.dpi, settings.max_dpi),
        "format": request.format.value,
        "quality": request.quality,
        "color_mode": request.color_mode.value,
        "filename_prefix": request.filename_prefix,
    }

    background_tasks.add_task(run_conversion, job_id, pdf_paths, pdf_names, req_dict)

    return JobResponse(job_id=job_id, status=JobStatus.CONVERTING, progress=0, total=1)


@router.get("/job/{job_id}", response_model=JobResponse)
async def job_status(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return JobResponse(
        job_id=job["id"],
        status=job["status"],
        progress=job["progress"],
        total=job["total"],
        pdfs=job.get("pdfs", []),
        download_url=job.get("download_url"),
        error=job.get("error"),
    )


@router.get("/download/{job_id}")
async def download_zip(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job["status"] != JobStatus.DONE:
        raise HTTPException(400, "Conversion not complete yet")

    zip_path = get_zip_path(job_id)
    if not zip_path.exists():
        raise HTTPException(404, "ZIP file not found")

    return FileResponse(
        path=zip_path,
        media_type="application/zip",
        filename=f"converted_{job_id[:8]}.zip",
    )


@router.get("/download/{job_id}/single")
async def download_single(job_id: str):
    """Download a single image file directly (only valid when exactly 1 page was converted)."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    if job["status"] != JobStatus.DONE:
        raise HTTPException(400, "Conversion not complete yet")

    output_files = job.get("output_files", [])
    if len(output_files) != 1:
        raise HTTPException(400, f"Single download requires exactly 1 page, but {len(output_files)} were converted")

    file_path = Path(output_files[0])
    if not file_path.exists():
        raise HTTPException(404, "Image file not found")

    suffix = file_path.suffix.lower()
    media_types = {
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".png": "image/png", ".webp": "image/webp", ".tiff": "image/tiff",
    }
    media_type = media_types.get(suffix, "application/octet-stream")

    return FileResponse(path=file_path, media_type=media_type, filename=file_path.name)
