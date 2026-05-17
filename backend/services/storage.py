import shutil
from pathlib import Path
from config import settings


def get_upload_path(job_id: str) -> Path:
    p = settings.upload_dir / job_id
    p.mkdir(parents=True, exist_ok=True)
    return p


def get_thumbnail_path(job_id: str, pdf_index: int) -> Path:
    p = settings.thumbnail_dir / job_id / str(pdf_index)
    p.mkdir(parents=True, exist_ok=True)
    return p


def get_output_path(job_id: str) -> Path:
    p = settings.output_dir / job_id
    p.mkdir(parents=True, exist_ok=True)
    return p


def get_zip_path(job_id: str) -> Path:
    return settings.output_dir / f"{job_id}.zip"


def cleanup_job(job_id: str):
    """Remove all files associated with a job."""
    for base in [settings.upload_dir, settings.thumbnail_dir, settings.output_dir]:
        path = base / job_id
        if path.exists():
            shutil.rmtree(path, ignore_errors=True)

    zip_path = get_zip_path(job_id)
    if zip_path.exists():
        zip_path.unlink()
