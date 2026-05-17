from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    app_name: str = "PDF to Image Converter"
    max_file_size_mb: int = 100
    max_files_per_upload: int = 20
    upload_dir: Path = Path("uploads")
    output_dir: Path = Path("outputs")
    thumbnail_dir: Path = Path("thumbnails")
    thumbnail_dpi: int = 100
    max_dpi: int = 600

    class Config:
        env_file = ".env"


settings = Settings()

# Ensure directories exist
settings.upload_dir.mkdir(exist_ok=True)
settings.output_dir.mkdir(exist_ok=True)
settings.thumbnail_dir.mkdir(exist_ok=True)
