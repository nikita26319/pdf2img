import asyncio
import uuid
from datetime import datetime
from typing import Any, Optional
from models.schemas import JobStatus

# In-memory job store — no database needed
jobs: dict[str, dict[str, Any]] = {}


def create_job(pdf_names: list[str]) -> str:
    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "id": job_id,
        "status": JobStatus.UPLOADING,
        "progress": 0,
        "total": len(pdf_names),
        "pdfs": [],
        "download_url": None,
        "error": None,
        "created_at": datetime.utcnow().isoformat(),
    }
    return job_id


def get_job(job_id: str) -> Optional[dict]:
    return jobs.get(job_id)


def update_job(job_id: str, **kwargs):
    if job_id in jobs:
        jobs[job_id].update(kwargs)


async def run_thumbnail_generation(job_id: str, pdf_paths: list[str], pdf_names: list[str]):
    from services.converter import generate_thumbnails

    update_job(job_id, status=JobStatus.GENERATING_THUMBNAILS, total=len(pdf_paths))
    pdf_infos = []

    for i, (pdf_path, pdf_name) in enumerate(zip(pdf_paths, pdf_names)):
        try:
            thumbnails = await asyncio.to_thread(
                generate_thumbnails, pdf_path, job_id, i
            )
            pdf_infos.append({
                "pdf_index": i,
                "filename": pdf_name,
                "total_pages": len(thumbnails),
                "thumbnails": thumbnails,
            })
            update_job(job_id, progress=i + 1)
        except Exception as e:
            update_job(job_id, status=JobStatus.ERROR, error=f"Error processing {pdf_name}: {str(e)}")
            return

    update_job(job_id, status=JobStatus.READY, pdfs=pdf_infos, progress=len(pdf_paths))


async def run_conversion(job_id: str, pdf_paths: list[str], pdf_names: list[str], request: dict):
    from services.converter import convert_selected_pages, build_zip

    update_job(job_id, status=JobStatus.CONVERTING, progress=0)

    selections = request["selections"]
    total = sum(len(s["page_numbers"]) for s in selections)
    update_job(job_id, total=total)

    all_files = []
    done = 0

    for sel in selections:
        pdf_index = sel["pdf_index"]
        page_numbers = sel["page_numbers"]
        if not page_numbers:
            continue

        pdf_path = pdf_paths[pdf_index]
        pdf_name = pdf_names[pdf_index]

        try:
            files = await asyncio.to_thread(
                convert_selected_pages,
                pdf_path,
                job_id,
                pdf_index,
                pdf_name,
                page_numbers,
                request["dpi"],
                request["format"],
                request["quality"],
                request["color_mode"],
                request["filename_prefix"],
            )
            all_files.extend(files)
            done += len(page_numbers)
            update_job(job_id, progress=done)
        except Exception as e:
            update_job(job_id, status=JobStatus.ERROR, error=str(e))
            return

    zip_path = await asyncio.to_thread(build_zip, job_id, all_files)
    update_job(
        job_id,
        status=JobStatus.DONE,
        progress=total,
        output_files=all_files,
        download_url=f"/api/download/{job_id}",
    )
