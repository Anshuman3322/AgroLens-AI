"""
Image validation and preprocessing service.
"""

import io
from PIL import Image, ImageFilter
from backend.core.config import settings


class ImageValidationError(Exception):
    """Raised when an uploaded image fails validation."""
    pass


def validate_image(file_bytes: bytes, content_type: str | None = None) -> None:
    """Validate uploaded image: size, format, and decodability."""
    # Check size
    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise ImageValidationError(
            f"Image too large. Maximum size is {settings.MAX_IMAGE_SIZE_MB} MB."
        )

    if len(file_bytes) < 100:
        raise ImageValidationError("File is too small to be a valid image.")

    # Check MIME type if provided
    if content_type and content_type not in settings.ALLOWED_MIME_TYPES:
        raise ImageValidationError(
            f"Unsupported image type: {content_type}. "
            f"Allowed: {', '.join(settings.ALLOWED_MIME_TYPES)}"
        )

    # Try to open the image
    try:
        img = Image.open(io.BytesIO(file_bytes))
        img.verify()
    except Exception:
        raise ImageValidationError("File is not a valid image or is corrupted.")


def preprocess_image(file_bytes: bytes) -> Image.Image:
    """
    Preprocess an image for AI model input:
    - Convert to RGB
    - Light noise reduction
    - Resize to 224×224
    """
    img = Image.open(io.BytesIO(file_bytes)).convert("RGB")

    # Light noise reduction
    img = img.filter(ImageFilter.MedianFilter(size=3))

    # Resize to model input size
    img = img.resize((224, 224), Image.LANCZOS)

    return img
