"""
AI model service — Real PyTorch EfficientNet B0 inference (38 PlantVillage classes)
with mock fallback.
"""

import io
import hashlib
from PIL import Image

from backend.core.config import settings


# ── All 38 PlantVillage classes ─────────────────────────────────────────────

CLASS_NAMES = [
    "Apple___Apple_scab",
    "Apple___Black_rot",
    "Apple___Cedar_apple_rust",
    "Apple___healthy",
    "Blueberry___healthy",
    "Cherry_(including_sour)___Powdery_mildew",
    "Cherry_(including_sour)___healthy",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot",
    "Corn_(maize)___Common_rust_",
    "Corn_(maize)___Northern_Leaf_Blight",
    "Corn_(maize)___healthy",
    "Grape___Black_rot",
    "Grape___Esca_(Black_Measles)",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
    "Grape___healthy",
    "Orange___Haunglongbing_(Citrus_greening)",
    "Peach___Bacterial_spot",
    "Peach___healthy",
    "Pepper,_bell___Bacterial_spot",
    "Pepper,_bell___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Raspberry___healthy",
    "Soybean___healthy",
    "Squash___Powdery_mildew",
    "Strawberry___Leaf_scorch",
    "Strawberry___healthy",
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
]

# Mapping: raw class name → human-readable display info
CLASS_INFO = {}
for _cls in CLASS_NAMES:
    parts = _cls.split("___")
    crop_raw = parts[0].replace("_", " ").replace(",", ",").strip()
    disease_raw = parts[1].replace("_", " ").strip() if len(parts) > 1 else "Unknown"
    is_healthy = disease_raw.lower() == "healthy"

    # Determine crop emoji
    crop_emojis = {
        "apple": "🍎", "blueberry": "🫐", "cherry (including sour)": "🍒",
        "corn (maize)": "🌽", "grape": "🍇", "orange": "🍊",
        "peach": "🍑", "pepper, bell": "🫑", "potato": "🥔",
        "raspberry": "🍇", "soybean": "🌱", "squash": "🎃",
        "strawberry": "🍓", "tomato": "🍅",
    }
    emoji = crop_emojis.get(crop_raw.lower(), "🌱")

    CLASS_INFO[_cls] = {
        "disease": "Healthy" if is_healthy else disease_raw.title(),
        "crop": crop_raw.title(),
        "emoji": emoji if not is_healthy else "✅",
        "is_healthy": is_healthy,
        "scientific": "N/A",  # Will be enriched by LLM
    }


# ── PyTorch Model Loader (lazy, singleton) ──────────────────────────────────

_model = None
_transform = None


def _load_pytorch_model():
    """Load the EfficientNet B0 model (lazy initialization)."""
    global _model, _transform

    if _model is not None:
        return _model, _transform

    import torch
    from torchvision import models, transforms

    device = torch.device("cpu")

    # Build the same architecture used during training
    model = models.efficientnet_b0(pretrained=False)
    model.classifier[1] = torch.nn.Linear(model.classifier[1].in_features, 38)

    # Load trained weights
    model_path = settings.MODEL_PATH
    model.load_state_dict(torch.load(model_path, map_location=device))
    model.eval()
    _model = model

    # Same transforms as validation pipeline
    _transform = transforms.Compose([
        transforms.Resize((256, 256)),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    print(f"[Model] EfficientNet B0 loaded from {model_path} (38 classes)")
    return _model, _transform


# ── Prediction Functions ────────────────────────────────────────────────────

def _pytorch_predict(file_bytes: bytes) -> dict:
    """
    Run real PyTorch EfficientNet B0 inference on an image.
    Returns {disease_class, confidence}.
    """
    import torch

    model, transform = _load_pytorch_model()

    # Preprocess: open image, apply transforms
    image = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    img_tensor = transform(image).unsqueeze(0)  # Add batch dimension

    # Inference
    with torch.no_grad():
        output = model(img_tensor)
        probs = torch.softmax(output, dim=1)
        confidence, pred_idx = torch.max(probs, 1)

    class_name = CLASS_NAMES[pred_idx.item()]
    return {
        "disease_class": class_name,
        "confidence": float(confidence.item()),
    }


def _mock_predict(file_bytes: bytes) -> dict:
    """
    Deterministic mock prediction based on image hash.
    Used when MODEL_TYPE=mock or PyTorch unavailable.
    """
    img_hash = hashlib.md5(file_bytes).hexdigest()
    hash_int = int(img_hash[:8], 16)

    class_idx = hash_int % len(CLASS_NAMES)
    confidence_raw = 70 + (hash_int % 29)
    confidence = confidence_raw / 100.0

    return {
        "disease_class": CLASS_NAMES[class_idx],
        "confidence": confidence,
    }


# ── Severity Classification ────────────────────────────────────────────────

def _classify_severity(confidence: float) -> str:
    """Map confidence score (0–1) to severity label."""
    if confidence > 0.8:
        return "high"
    elif confidence >= 0.5:
        return "medium"
    return "low"


def _severity_to_frontend(severity_label: str, is_healthy: bool) -> str:
    """Map severity + health status to frontend severity levels."""
    if is_healthy:
        return "healthy"
    mapping = {"high": "critical", "medium": "moderate", "low": "mild"}
    return mapping.get(severity_label, "mild")


# ── Main Entry Point ────────────────────────────────────────────────────────

def predict_disease(file_bytes: bytes) -> dict:
    """
    Main prediction entry point.
    Uses real PyTorch model when MODEL_TYPE=efficientnet,
    falls back to mock otherwise.
    Returns full result dict for the frontend.
    """
    model_type = settings.MODEL_TYPE.lower()

    if model_type == "efficientnet":
        try:
            raw = _pytorch_predict(file_bytes)
        except Exception as e:
            print(f"[Model] PyTorch inference failed: {e}, falling back to mock")
            raw = _mock_predict(file_bytes)
    else:
        raw = _mock_predict(file_bytes)

    # Look up class info
    disease_class = raw["disease_class"]
    confidence = raw["confidence"]
    info = CLASS_INFO.get(disease_class, CLASS_INFO[CLASS_NAMES[0]])

    severity_label = _classify_severity(confidence)
    frontend_severity = _severity_to_frontend(severity_label, info["is_healthy"])

    # Build generic solution steps based on severity
    if info["is_healthy"]:
        solution_steps = [
            {"day": "Routine", "action": "Continue regular watering and fertilization."},
            {"day": "Weekly", "action": "Monitor leaves for any new discoloration or spots."},
        ]
        prevention = ["Maintain soil health with organic compost", "Rotate crops every season", "Keep field clean of weeds"]
        organic = ["Regular compost tea application", "Mulching for moisture retention"]
        chemical = []
        explanation_en = f"Great news! Your {info['crop']} crop appears healthy. Keep up the good care practices."
        explanation_hi = f"बढ़िया खबर! आपकी {info['crop']} फसल स्वस्थ दिखती है। अच्छी देखभाल जारी रखें।"
    else:
        solution_steps = [
            {"day": "Day 1", "action": f"Identify and isolate affected {info['crop']} plants immediately."},
            {"day": "Day 2-3", "action": f"Remove infected leaves/parts showing signs of {info['disease']}."},
            {"day": "Day 5-7", "action": "Apply recommended fungicide/pesticide. Consult the AI Insights section below."},
            {"day": "Day 14", "action": "Re-inspect crop. Apply second round of treatment if needed."},
        ]
        prevention = [
            "Practice crop rotation every season",
            "Use drip irrigation instead of overhead watering",
            "Ensure adequate plant spacing for air circulation",
            "Use certified disease-free seeds/seedlings",
        ]
        organic = ["Neem oil spray (5ml/L water)", "Trichoderma bio-fungicide", "Garlic + chili extract spray"]
        chemical = ["Consult local agricultural officer for approved chemicals"]
        explanation_en = (
            f"Your {info['crop']} plant shows signs of {info['disease']}. "
            f"AI confidence is {round(confidence * 100)}%. "
            f"See the AI Insights section below for detailed causes, symptoms, and treatment."
        )
        explanation_hi = (
            f"आपके {info['crop']} में {info['disease']} के लक्षण दिखे हैं। "
            f"AI कॉन्फिडेंस {round(confidence * 100)}% है। "
            f"विस्तृत जानकारी के लिए नीचे AI Insights देखें।"
        )

    return {
        "disease": info["disease"],
        "disease_class": disease_class,
        "scientific": info["scientific"],
        "crop": info["crop"],
        "emoji": info["emoji"],
        "confidence": round(confidence * 100),
        "confidence_raw": round(confidence, 4),
        "severity": frontend_severity,
        "severity_label": severity_label,
        "solution_steps": solution_steps,
        "prevention": prevention,
        "organic": organic,
        "chemical": chemical,
        "explanation_en": explanation_en,
        "explanation_hi": explanation_hi,
    }
