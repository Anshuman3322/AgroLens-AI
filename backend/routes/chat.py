"""
/chat and /translate routes — agriculture chatbot with native multilingual support.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.services.llm_service import chat, translate, detect_language


router = APIRouter()


class ChatRequest(BaseModel):
    query: str
    user_language: str = "auto"  # "auto", "en", "hi", "mr"
    context: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    detected_language: str
    is_agriculture: bool = True


class TranslateRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str


class TranslateResponse(BaseModel):
    translated: str
    source_lang: str
    target_lang: str


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    """
    Process a farming-related query and respond in the user's language natively.
    Language is auto-detected or explicitly specified.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    if len(request.query) > 2000:
        raise HTTPException(status_code=400, detail="Query too long. Maximum 2000 characters.")

    try:
        result = await chat(
            user_query=request.query.strip(),
            user_language=request.user_language,
            context=request.context
        )
        return ChatResponse(
            response=result["response"],
            detected_language=result["detected_language"],
            is_agriculture=result.get("is_agriculture", True),
        )
    except Exception:
        # Determine fallback language
        lang = request.user_language if request.user_language != "auto" else "en"
        fallback_msgs = {
            "en": "I'm sorry, I couldn't process your request. Kisan Helpline: 1800-180-1551 (Toll Free).",
            "hi": "क्षमा करें, आपका अनुरोध संसाधित नहीं हो सका। किसान हेल्पलाइन: 1800-180-1551 (टोल फ्री)।",
            "mr": "माफ करा, तुमची विनंती प्रक्रिया होऊ शकली नाही. किसान हेल्पलाइन: 1800-180-1551 (टोल फ्री).",
        }
        return ChatResponse(
            response=fallback_msgs.get(lang, fallback_msgs["en"]),
            detected_language=lang,
            is_agriculture=True,
        )


@router.post("/translate", response_model=TranslateResponse)
async def translate_endpoint(request: TranslateRequest):
    """
    Translate text between English, Hindi, and Marathi.
    """
    if not request.text or not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    valid_langs = {"en", "hi", "mr"}
    if request.source_lang not in valid_langs or request.target_lang not in valid_langs:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported language. Supported: {', '.join(valid_langs)}",
        )

    try:
        translated = await translate(request.text.strip(), request.source_lang, request.target_lang)
        return TranslateResponse(
            translated=translated,
            source_lang=request.source_lang,
            target_lang=request.target_lang,
        )
    except Exception:
        return TranslateResponse(
            translated=request.text.strip(),
            source_lang=request.source_lang,
            target_lang=request.target_lang,
        )
