import zipfile
from pathlib import Path
from pdf2image import convert_from_path
from PIL import Image
from config import settings
from services.storage import get_thumbnail_path, get_output_path, get_zip_path


def generate_thumbnails(pdf_path: str, job_id: str, pdf_index: int) -> list[dict]:
    """Convert all pages to low-res thumbnails for the page picker UI."""
    thumb_dir = get_thumbnail_path(job_id, pdf_index)
    pages = convert_from_path(pdf_path, dpi=settings.thumbnail_dpi)
    result = []

    for i, page in enumerate(pages):
        page = page.convert("RGB")
        filename = f"page_{i+1:04d}.jpg"
        filepath = thumb_dir / filename
        page.save(filepath, "JPEG", quality=70)
        w, h = page.size
        result.append({
            "page_number": i + 1,
            "url": f"/thumbnails/{job_id}/{pdf_index}/{filename}",
            "width": w,
            "height": h,
        })

    return result


def convert_selected_pages(
    pdf_path: str,
    job_id: str,
    pdf_index: int,
    pdf_name: str,
    page_numbers: list[int],
    dpi: int,
    fmt: str,
    quality: int,
    color_mode: str,
    filename_prefix: str,
) -> list[str]:
    """Convert only selected pages at full quality."""
    out_dir = get_output_path(job_id) / str(pdf_index)
    out_dir.mkdir(parents=True, exist_ok=True)

    # pdf2image uses 1-based pages
    pages = convert_from_path(
        pdf_path,
        dpi=dpi,
        first_page=min(page_numbers),
        last_page=max(page_numbers),
    )

    # Map page index back to page_number
    page_map = {min(page_numbers) + i: page for i, page in enumerate(pages)}

    ext_map = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp", "TIFF": "tiff"}
    ext = ext_map.get(fmt, "jpg")

    base_name = filename_prefix if filename_prefix else Path(pdf_name).stem
    saved = []

    for seq_idx, page_num in enumerate(page_numbers):
        if page_num not in page_map:
            continue
        page = page_map[page_num]

        # Apply color mode
        if color_mode == "L":
            page = page.convert("L")
        elif color_mode == "1":
            page = page.convert("L").convert("1")
        else:
            page = page.convert("RGB")

        # Use sequence index for filename so drag-reorder is preserved in output
        filename = f"{base_name}_{seq_idx+1:04d}_p{page_num}.{ext}"
        filepath = out_dir / filename

        save_kwargs = {}
        if fmt == "JPEG":
            save_kwargs["quality"] = quality
        elif fmt == "WEBP":
            save_kwargs["quality"] = quality
        elif fmt == "TIFF":
            save_kwargs["compression"] = "tiff_lzw"

        page.save(filepath, fmt, **save_kwargs)
        saved.append(str(filepath))

    return saved


def build_zip(job_id: str, all_files: list[str]) -> str:
    """Zip all converted images into a single downloadable archive."""
    zip_path = get_zip_path(job_id)

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for filepath in all_files:
            p = Path(filepath)
            # Keep folder structure: pdf_index/filename
            parts = p.parts
            # Find job_id in path and take everything after
            try:
                idx = parts.index(job_id)
                arcname = "/".join(parts[idx + 1:])
            except ValueError:
                arcname = p.name
            zf.write(p, arcname=arcname)

    return str(zip_path)
