"""
Application configuration — loads from environment variables / .env file.
"""

import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    # Gemini (Google) LLM
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

    # Sarvam AI
    SARVAM_API_KEY: str = os.getenv("SARVAM_API_KEY", "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV")

    # AI Model
    MODEL_TYPE: str = os.getenv("MODEL_TYPE", "mock")  # "mock" | "efficientnet"
    MODEL_PATH: str = os.getenv("MODEL_PATH", "backend/models/efficientnet.pth")

    # Server
    CORS_ORIGINS: list[str] = os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:5174"
    ).split(",")

    # Limits
    MAX_IMAGE_SIZE_MB: int = int(os.getenv("MAX_IMAGE_SIZE_MB", "10"))
    ALLOWED_MIME_TYPES: list[str] = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/bmp",
    ]


settings = Settings()
