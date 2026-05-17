from pydantic import BaseModel
from typing import Optional
from enum import Enum


class ImageFormat(str, Enum):
    JPEG = "JPEG"
    PNG = "PNG"
    WEBP = "WEBP"
    TIFF = "TIFF"


class ColorMode(str, Enum):
    RGB = "RGB"
    GRAYSCALE = "L"
    BW = "1"


class PageSelection(BaseModel):
    pdf_index: int
    page_numbers: list[int]  # 1-based page numbers


class ConvertRequest(BaseModel):
    selections: list[PageSelection]
    dpi: int = 300
    format: ImageFormat = ImageFormat.JPEG
    quality: int = 95
    color_mode: ColorMode = ColorMode.RGB
    filename_prefix: str = ""


class ThumbnailPage(BaseModel):
    page_number: int
    url: str
    width: int
    height: int


class PDFInfo(BaseModel):
    pdf_index: int
    filename: str
    total_pages: int
    thumbnails: list[ThumbnailPage]


class JobStatus(str, Enum):
    UPLOADING = "uploading"
    GENERATING_THUMBNAILS = "generating_thumbnails"
    READY = "ready"
    CONVERTING = "converting"
    DONE = "done"
    ERROR = "error"


class JobResponse(BaseModel):
    job_id: str
    status: JobStatus
    progress: int = 0
    total: int = 0
    pdfs: list[PDFInfo] = []
    download_url: Optional[str] = None
    error: Optional[str] = None
