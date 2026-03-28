"""
LLM service — Grok (xAI) powered recommendations and chatbot with predefined fallback.
"""

import json
import httpx
from backend.core.config import settings


# ── Fallback knowledge base ─────────────────────────────────────────────────

FALLBACK_RECOMMENDATIONS = {
    "early blight": {
        "causes": [
            "Fungus Alternaria solani thrives in warm, humid conditions (24-29°C)",
            "Spreads through infected plant debris left in the soil",
            "Overhead irrigation creates leaf moisture that promotes fungal growth",
            "Poor air circulation due to dense planting",
        ],
        "symptoms": [
            "Dark brown concentric ring-shaped spots (target pattern) on lower leaves",
            "Yellowing around the spots, leaves may dry and fall off",
            "Stem lesions appear as dark sunken areas",
            "Fruits develop leathery dark spots near the stem end",
        ],
        "treatment": [
            "Remove and destroy all infected leaves immediately",
            "Apply Mancozeb 75% WP at 2.5g per litre of water",
            "Spray copper-based fungicide (Blitox 50) every 7 days",
            "Add potassium fertilizer to boost plant immunity",
        ],
        "prevention": [
            "Practise crop rotation — do not grow tomatoes in the same field for 2 years",
            "Use drip irrigation instead of overhead watering",
            "Ensure adequate spacing between plants for air circulation",
            "Use certified disease-free seed material",
        ],
    },
    "late blight": {
        "causes": [
            "Oomycete Phytophthora infestans thrives in cool, wet weather (10-25°C)",
            "Spreads rapidly through wind-blown spores in humid conditions",
            "Infected seed tubers carry the pathogen into new fields",
            "Waterlogged or poorly drained soils accelerate the disease",
        ],
        "symptoms": [
            "Irregular water-soaked grey-green patches on leaves",
            "White fuzzy mold growth on underside of leaves in moist conditions",
            "Dark brown lesions on stems causing wilting",
            "Tubers develop reddish-brown granular rot beneath the skin",
        ],
        "treatment": [
            "URGENT: Remove and destroy all infected plants immediately",
            "Spray Metalaxyl + Mancozeb (Ridomil Gold) at 2.5g/L water",
            "Apply copper hydroxide fungicide every 5-7 days during wet weather",
            "Harvest unaffected tubers early to prevent further infection",
        ],
        "prevention": [
            "Use late blight-resistant potato/tomato varieties",
            "Avoid overhead irrigation and water at plant base",
            "Ensure proper field drainage to prevent waterlogging",
            "Destroy all volunteer plants and infected crop debris after harvest",
        ],
    },
    "powdery mildew": {
        "causes": [
            "Fungus Erysiphe cichoracearum favours warm dry days and cool nights",
            "Overcrowding of plants reduces air circulation",
            "Excessive nitrogen fertilization promotes lush growth susceptible to the fungus",
            "Shaded areas with poor sunlight exposure",
        ],
        "symptoms": [
            "White powdery patches on upper surface of leaves",
            "Leaves curl, yellow, and eventually dry out",
            "Stunted plant growth and reduced flowering",
            "Young shoots become distorted and covered in white powder",
        ],
        "treatment": [
            "Remove heavily infected plant parts and destroy them",
            "Spray sulfur-based fungicide (Sulfur 80% WP at 3g/L)",
            "Apply Tebuconazole 25% EW at 1ml/L if sulfur is insufficient",
            "Repeat application after 7 days for full control",
        ],
        "prevention": [
            "Select resistant varieties for your region",
            "Maintain proper spacing for air flow",
            "Avoid excess nitrogen fertilisation",
            "Water at the base, never on leaves",
        ],
    },
    "leaf blast": {
        "causes": [
            "Fungus Magnaporthe oryzae spreads through airborne spores",
            "Excess nitrogen application makes plants highly susceptible",
            "High humidity (>90%) and moderate temperatures (25-28°C) favour the disease",
            "Continuous rice cultivation without crop rotation",
        ],
        "symptoms": [
            "Diamond or spindle-shaped lesions with grey centres and brown borders on leaves",
            "Lesions enlarge and merge, causing entire leaves to die",
            "Neck blast causes rotting at the base of the grain panicle",
            "Severely infected fields show a burnt appearance",
        ],
        "treatment": [
            "URGENT: Stop irrigation immediately and drain the field",
            "Apply Tricyclazole 75% WP at 0.6g/L as an emergency spray",
            "Re-inspect after 3-4 days and repeat spray if needed",
            "Contact your local agricultural officer if damage exceeds 30%",
        ],
        "prevention": [
            "Use blast-resistant rice varieties (IR64, Samba Mahsuri)",
            "Apply nitrogen in split doses, never all at once",
            "Maintain shallow flooding to control humidity",
            "Destroy all infected crop stubble after harvest",
        ],
    },
    "bacterial spot": {
        "causes": [
            "Bacteria Xanthomonas campestris spreads through rain splash and contaminated tools",
            "Warm, humid weather (24-30°C) with frequent rain promotes infection",
            "Infected seeds introduce bacteria into new plantings",
            "Overhead irrigation spreads the bacteria rapidly",
        ],
        "symptoms": [
            "Small, dark, water-soaked spots on leaves that turn brown",
            "Raised, scab-like lesions on fruit surfaces",
            "Leaf spots may merge, causing large areas of dead tissue",
            "Defoliation in severe cases leading to sun-scalded fruits",
        ],
        "treatment": [
            "Remove and destroy all infected plant material",
            "Apply copper-based bactericide (copper hydroxide) at 2g/L",
            "Use streptomycin sulfate spray at 0.5g/L for severe infections",
            "Avoid working with plants when foliage is wet",
        ],
        "prevention": [
            "Use certified disease-free seeds and transplants",
            "Practice crop rotation with non-solanaceous crops for 2-3 years",
            "Avoid overhead irrigation — use drip systems",
            "Sanitize pruning tools between plants with 10% bleach solution",
        ],
    },
    "healthy": {
        "causes": [
            "No disease detected — your crop is in good health",
            "Proper nutrition and watering are maintaining plant vigour",
            "Good agricultural practices are preventing disease onset",
        ],
        "symptoms": [
            "Leaves are green and free of spots or discoloration",
            "Strong stem and root development observed",
            "Normal flowering and fruit development",
        ],
        "treatment": [
            "No treatment needed — your crop is healthy!",
            "Continue regular watering and fertilisation schedule",
            "Monitor weekly for any signs of discoloration",
        ],
        "prevention": [
            "Maintain soil health with organic compost",
            "Rotate crops every season",
            "Keep the field clean of weeds and debris",
        ],
    },
}

FALLBACK_CHAT_RESPONSES = {
    "en": {
        "pest": "For pest control, try neem oil spray (5ml/L water) every 5 days. For severe infestations, use approved insecticides. Always identify the pest first before applying any chemical treatment.",
        "water": "Most crops need 25-50mm of water per week. Use drip irrigation when possible. Water early morning or late evening. Avoid waterlogging as it promotes root diseases.",
        "fertilizer": "Apply balanced NPK fertilizer based on soil test results. For most vegetables, use 120:60:60 kg/ha NPK ratio. Apply nitrogen in 2-3 split doses for better absorption.",
        "soil": "Test your soil pH every season. Most crops prefer pH 6.0-7.0. Add lime for acidic soil, gypsum for alkaline. Regular compost improves soil structure and water retention.",
        "blight": "For blight: 1) Remove infected leaves immediately. 2) Spray Mancozeb at 2.5g/L water. 3) Repeat after 7 days. 4) Use drip irrigation to prevent leaf moisture.",
        "default": "I recommend consulting your local agricultural extension officer. Ensure proper watering, balanced fertilization, and regular monitoring of your crops for any signs of disease or pest damage.",
        "off_topic": "Please ask farming-related questions only. I can help with crop diseases, pest control, fertilizers, soil health, irrigation, and farming best practices.",
    },
    "hi": {
        "कीट": "कीट नियंत्रण के लिए नीम तेल (5ml/L पानी) का हर 5 दिन छिड़काव करें। गंभीर हमले पर इमिडाक्लोप्रिड जैसी मान्यता प्राप्त कीटनाशकों का उपयोग करें। पहले कीट की पहचान करें।",
        "पानी": "अधिकतर फसलों को प्रति सप्ताह 25-50mm पानी चाहिए। ड्रिप सिंचाई का उपयोग करें। सुबह जल्दी या शाम को पानी दें। जलभराव से बचें क्योंकि यह जड़ रोग फैलाता है।",
        "खाद": "मिट्टी परीक्षण के आधार पर संतुलित NPK खाद डालें। अधिकतर सब्जियों के लिए 120:60:60 kg/ha NPK अनुपात उपयोग करें। नाइट्रोजन 2-3 बार में डालें।",
        "मिट्टी": "हर मौसम में मिट्टी का pH जांचें। अधिकतर फसलें pH 6.0-7.0 पसंद करती हैं। अम्लीय मिट्टी में चूना डालें, क्षारीय में जिप्सम। नियमित कम्पोस्ट डालें।",
        "ब्लाइट": "ब्लाइट के लिए: 1) संक्रमित पत्तियाँ तुरंत हटाएं। 2) मैन्कोज़ेब 2.5g/L पानी में मिलाकर छिड़कें। 3) 7 दिन बाद दोहराएं। 4) ड्रिप सिंचाई का उपयोग करें।",
        "रोग": "फसल में रोग के लक्षण दिखें तो: 1) प्रभावित पत्तियाँ हटाएं। 2) फफूंदनाशक का छिड़काव करें। 3) फसल चक्र अपनाएं। 4) कृषि विशेषज्ञ से मिलें।",
        "default": "अपनी फसल और क्षेत्र के लिए विशेष सलाह के लिए अपने स्थानीय कृषि अधिकारी से मिलें। किसान हेल्पलाइन: 1800-180-1551 (टोल फ्री)।",
        "off_topic": "कृपया कृषि से संबंधित प्रश्न पूछें। मैं फसल रोग, कीट नियंत्रण, खाद, मिट्टी स्वास्थ्य, सिंचाई और खेती की सर्वोत्तम प्रथाओं में मदद कर सकता हूँ।",
    },
    "mr": {
        "कीड": "कीड नियंत्रणासाठी कडुनिंबाचे तेल (5ml/L पाणी) दर 5 दिवसांनी फवारा. गंभीर हल्ल्यासाठी मान्यताप्राप्त कीटकनाशके वापरा. आधी कीडीची ओळख करा.",
        "पाणी": "बहुतांश पिकांना दर आठवड्याला 25-50mm पाणी लागते. ठिबक सिंचन वापरा. सकाळी लवकर किंवा संध्याकाळी पाणी द्या. पाणी साचणे टाळा.",
        "खत": "मातीच्या तपासणीनुसार संतुलित NPK खत टाका. बहुतांश भाज्यांसाठी 120:60:60 kg/ha NPK प्रमाण वापरा. नायट्रोजन 2-3 वेळा द्या.",
        "माती": "प्रत्येक हंगामात मातीचा pH तपासा. बहुतांश पिके pH 6.0-7.0 पसंत करतात. आम्ल मातीत चुना, क्षारीय मातीत जिप्सम टाका. नियमित कंपोस्ट वापरा.",
        "ब्लाइट": "ब्लाइटसाठी: 1) संक्रमित पाने लगेच काढा. 2) मॅन्कोझेब 2.5g/L पाण्यात मिसळून फवारा. 3) 7 दिवसांनी पुन्हा करा. 4) ठिबक सिंचन वापरा.",
        "रोग": "पिकात रोगाची लक्षणे दिसल्यास: 1) बाधित पाने काढा. 2) बुरशीनाशक फवारा. 3) पीक फेरपालट करा. 4) कृषी तज्ञांशी संपर्क साधा.",
        "default": "तुमच्या पिकांसाठी आणि भागासाठी विशेष सल्ल्यासाठी तुमच्या स्थानिक कृषी अधिकाऱ्यांशी संपर्क साधा. किसान हेल्पलाइन: 1800-180-1551 (टोल फ्री).",
        "off_topic": "कृपया शेतीसंबंधित प्रश्न विचारा. मी पिकांचे रोग, कीड नियंत्रण, खते, मातीचे आरोग्य, सिंचन आणि शेतीच्या सर्वोत्तम पद्धतींमध्ये मदत करू शकतो.",
    },
}


# ── Language Detection ───────────────────────────────────────────────────────

def detect_language(text: str) -> str:
    """
    Detect language from text using Unicode range analysis.
    Returns 'en', 'hi', or 'mr'. Defaults to 'en'.
    """
    if not text or not text.strip():
        return "en"

    devanagari_count = 0
    latin_count = 0
    total = 0

    for ch in text:
        code = ord(ch)
        if code > 127:  # Non-ASCII
            if 0x0900 <= code <= 0x097F:  # Devanagari block
                devanagari_count += 1
            total += 1
        elif ch.isalpha():
            latin_count += 1
            total += 1

    if total == 0:
        return "en"

    devanagari_ratio = devanagari_count / total

    if devanagari_ratio > 0.3:
        marathi_indicators = ["ळ", "ऱ", "आहे", "करा", "आहेत", "नाही", "कसे",
                              "पिक", "माती", "शेती", "फवारा", "सांगा"]
        text_lower = text.lower()
        marathi_score = sum(1 for m in marathi_indicators if m in text_lower)
        return "mr" if marathi_score >= 2 else "hi"

    return "en"


def _is_agriculture_related(query: str) -> bool:
    """Check if a query is related to agriculture/farming."""
    ag_keywords = [
        # English
        "crop", "farm", "plant", "soil", "seed", "water", "irrigat",
        "fertili", "pest", "disease", "blight", "mildew", "rust", "fungus",
        "harvest", "yield", "organic", "compost", "weed", "insect",
        "spray", "tomato", "rice", "wheat", "cotton", "maize", "potato",
        "onion", "sugarcane", "soybean", "vegetable", "fruit", "leaf",
        "root", "neem", "urea", "npk", "manure", "mulch", "drip",
        "greenhouse", "tractor", "agriculture", "kisan", "weather",
        # Hindi
        "फसल", "खेती", "पौधा", "मिट्टी", "बीज", "पानी", "सिंचाई",
        "खाद", "कीट", "रोग", "ब्लाइट", "फफूंद", "फसल", "उपज",
        "जैविक", "कम्पोस्ट", "खरपतवार", "कीटनाशक", "छिड़काव",
        "टमाटर", "धान", "गेहूं", "कपास", "मक्का", "आलू", "प्याज",
        "गन्ना", "सोयाबीन", "सब्जी", "फल", "पत्ती", "जड़", "नीम",
        "यूरिया", "उर्वरक", "किसान", "मौसम",
        # Marathi
        "पीक", "शेती", "रोप", "माती", "बियाणे", "सिंचन", "खत",
        "कीड", "फवारा", "ब्लाइट", "बुरशी", "उत्पादन", "सेंद्रिय",
        "कंपोस्ट", "तण", "कीटकनाशक", "टोमॅटो", "भात", "गहू",
        "कापूस", "मका", "कांदा", "ऊस", "भाजी", "फळ", "पान",
        "कडुनिंब", "शेतकरी", "हवामान",
        # Common greetings (allow them through)
        "hello", "hi", "namaste", "namaskar", "नमस्ते", "नमस्कार",
        "help", "मदद", "मदत", "thanks", "धन्यवाद",
    ]
    query_lower = query.lower()
    return any(kw in query_lower for kw in ag_keywords) or len(query.split()) <= 3


def _get_fallback_chat(query: str, lang: str = "en") -> str:
    """Return a predefined chat response in the specified language."""
    responses = FALLBACK_CHAT_RESPONSES.get(lang, FALLBACK_CHAT_RESPONSES["en"])
    query_lower = query.lower()

    for keyword, response in responses.items():
        if keyword != "default" and keyword != "off_topic" and keyword in query_lower:
            return response

    # Check disease keywords
    for disease_key in FALLBACK_RECOMMENDATIONS:
        if disease_key in query_lower:
            rec = FALLBACK_RECOMMENDATIONS[disease_key]
            if lang == "hi":
                return (
                    f"{disease_key.title()} के लिए:\n\n"
                    f"**उपचार:** {' '.join(rec['treatment'][:2])}\n\n"
                    f"**रोकथाम:** {' '.join(rec['prevention'][:2])}\n\n"
                    f"**लक्षण:** {' '.join(rec['symptoms'][:2])}"
                )
            elif lang == "mr":
                return (
                    f"{disease_key.title()} साठी:\n\n"
                    f"**उपचार:** {' '.join(rec['treatment'][:2])}\n\n"
                    f"**प्रतिबंध:** {' '.join(rec['prevention'][:2])}\n\n"
                    f"**लक्षणे:** {' '.join(rec['symptoms'][:2])}"
                )
            else:
                return (
                    f"For {disease_key.title()}:\n\n"
                    f"**Treatment:** {' '.join(rec['treatment'][:2])}\n\n"
                    f"**Prevention:** {' '.join(rec['prevention'][:2])}\n\n"
                    f"**Symptoms:** {' '.join(rec['symptoms'][:2])}"
                )

    return responses.get("default", FALLBACK_CHAT_RESPONSES["en"]["default"])


# ── Gemini (Google) LLM Integration ──────────────────────────────────────────────

async def _call_sarvam_chat(system_prompt: str, user_prompt: str) -> str | None:
    """Call Sarvam AI API natively."""
    if not settings.SARVAM_API_KEY:
        print("[Sarvam AI] Error: No API key found in configuration.")
        return None
    try:
        url = "https://api.sarvam.ai/v1/chat/completions"
        headers = {
            "api-subscription-key": settings.SARVAM_API_KEY,
            "Content-Type": "application/json"
        }
        data = {
            "model": "sarvam-30b",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.7,
            "max_tokens": 800
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, headers=headers, json=data)
            response.raise_for_status()
            rjson = response.json()
            return rjson["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"[Sarvam AI] Error calling chat completions: {e}")
        return None

async def _call_gemini(system_prompt: str, user_prompt: str) -> str | None:
    """Call Google Gemini API via SDK. Returns None on any failure."""
    if not settings.GEMINI_API_KEY:
        return None
    try:
        import google.generativeai as genai

        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel(
            model_name=settings.GEMINI_MODEL,
            system_instruction=system_prompt,
        )
        response = await model.generate_content_async(
            user_prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.7,
                max_output_tokens=800,
            )
        )
        return response.text
    except Exception as e:
        print(f"[Gemini LLM] Error: {e}")
        return None


def _get_fallback_recommendation(disease_name: str) -> dict:
    """Return predefined recommendation for a disease."""
    key = disease_name.lower().strip()
    rec = FALLBACK_RECOMMENDATIONS.get(key)
    if rec:
        rec_copy = dict(rec)
        rec_copy["disease_name"] = disease_name
        return rec_copy
    for k, v in FALLBACK_RECOMMENDATIONS.items():
        if k in key or key in k:
            rec_copy = dict(v)
            rec_copy["disease_name"] = disease_name
            return rec_copy
    fallback = dict(FALLBACK_RECOMMENDATIONS["healthy"])
    fallback["disease_name"] = disease_name
    return fallback


async def get_recommendation(disease_name: str, confidence: float = 0.0, language: str = "en", dataset_info: dict = None) -> dict:
    """
    Generate structured disease insights using Gemini LLM.
    Returns dict with keys: disease_name, causes, symptoms, prevention, treatment.
    Falls back to predefined knowledge base on failure.
    """
    lang_names = {"en": "English", "hi": "Hindi", "mr": "Marathi"}
    lang_name = lang_names.get(language, "English")

    system_prompt = (
        "You are an expert plant pathologist and agriculture advisor helping Indian farmers. "
        f"You MUST respond ONLY in {lang_name}. "
        "Return a valid JSON object with EXACTLY these 5 keys (DO NOT translate the keys, they must remain in English!):\n"
        '- "disease_name": string with the common name of the disease\n'
        '- "causes": array of 3-4 strings explaining why this disease occurs\n'
        '- "symptoms": array of 3-4 strings describing visible signs to look for\n'
        '- "prevention": array of 3-4 strings with preventive measures\n'
        '- "treatment": array of 3-4 strings with actionable treatment steps\n\n'
        "Rules:\n"
        "- Each point must be 1-2 sentences, simple farmer-friendly language\n"
        "- Include specific product names, dosages, and timings where applicable\n"
        "- Ensure one of the treatment or prevention steps explicitly mentions the BEST recommended fertilizer/fungicide from the dataset info provided.\n"
        "- For treatment, prioritize urgency based on confidence level\n"
        "- Return ONLY the JSON object, no markdown, no explanation\n"
    )
    user_prompt = (
        f'Disease detected: "{disease_name}"\n'
        f"AI confidence: {confidence}%\n"
        f"Dataset Info:\n{json.dumps(dataset_info, indent=2) if dataset_info else 'None'}\n\n"
        f"Provide disease_name, causes, symptoms, prevention, and treatment in {lang_name}. "
        "Make sure to reference the recommended fertilizers from the dataset if any."
    )

    llm_response = await _call_gemini(system_prompt, user_prompt)

    if llm_response:
        try:
            # Strip markdown code fences if present
            cleaned = llm_response.strip()
            if cleaned.startswith("```"):
                # Remove ```json or ``` prefix and trailing ```
                lines = cleaned.split("\n")
                if lines[0].startswith("```"):
                    lines = lines[1:]
                if lines and lines[-1].strip() == "```":
                    lines = lines[:-1]
                cleaned = "\n".join(lines)

            data = json.loads(cleaned)
            if isinstance(data, dict) and "treatment" in data and "causes" in data:
                # Ensure all required keys exist
                return {
                    "disease_name": data.get("disease_name", disease_name),
                    "causes": data.get("causes", []),
                    "symptoms": data.get("symptoms", []),
                    "prevention": data.get("prevention", []),
                    "treatment": data.get("treatment", []),
                }
        except json.JSONDecodeError:
            print(f"[Gemini LLM] Failed to parse JSON: {llm_response[:200]}")

    # Fallback to predefined knowledge base
    return _get_fallback_recommendation(disease_name)


# ── Chat Service ─────────────────────────────────────────────────────────────

async def chat(user_query: str, user_language: str = "en", context: str = None) -> dict:
    """
    Answer a farming-related query NATIVELY in the user's language.
    Returns dict with 'response', 'detected_language', and 'is_agriculture'.
    """
    detected_lang = detect_language(user_query)
    lang = user_language if user_language != "auto" else detected_lang

    lang_names = {"en": "English", "hi": "Hindi", "mr": "Marathi"}
    lang_name = lang_names.get(lang, "English")

    # Domain check
    is_agriculture = _is_agriculture_related(user_query)
    if not is_agriculture and not context:
        off_topic_responses = FALLBACK_CHAT_RESPONSES.get(lang, FALLBACK_CHAT_RESPONSES["en"])
        return {
            "response": off_topic_responses.get("off_topic", FALLBACK_CHAT_RESPONSES["en"]["off_topic"]),
            "detected_language": detected_lang,
            "is_agriculture": False,
        }

    # Try Gemini LLM with native language instruction
    system_prompt = (
        f"You are an expert agriculture assistant helping Indian farmers. "
        f"You MUST read and answer natively in {lang_name}. Do NOT just translate. "
        f"Give simple, practical farming advice in {lang_name}. "
        f"Keep responses short (under 150 words) and farmer-friendly. "
        f"If the user asks about a crop disease, respond with: 1) Disease Name, 2) Simple Explanation, 3) Suggested solution. "
        f"If the question is completely unrelated to agriculture, reply in {lang_name}: "
        f"'Please ask farming-related questions only.'"
    )
    
    if context:
        user_prompt = f"Context from previous scans or conversation (Keep this in mind): {context}\n\nUser Question: {user_query}"
    else:
        user_prompt = user_query

    llm_response = await _call_sarvam_chat(system_prompt, user_prompt)
    if llm_response:
        return {
            "response": llm_response,
            "detected_language": detected_lang,
            "is_agriculture": True,
        }

    # Fallback
    return {
        "response": _get_fallback_chat(user_query, lang),
        "detected_language": detected_lang,
        "is_agriculture": True,
    }


# ── Translation Service ──────────────────────────────────────────────────────

_TRANSLATIONS = {
    "hi_to_en": {
        "मेरी फसल में बीमारी है": "My crop has a disease",
        "टमाटर की पत्तियों पर धब्बे": "Spots on tomato leaves",
        "कीट नियंत्रण कैसे करें": "How to control pests",
        "फसल को पानी कब दें": "When to water the crop",
        "मिट्टी की जांच": "Soil testing",
        "जैविक खेती": "Organic farming",
        "नमस्ते": "Hello",
        "धन्यवाद": "Thank you",
    },
    "mr_to_en": {
        "माझ्या पिकाला रोग लागला": "My crop has a disease",
        "टोमॅटोच्या पानांवर डाग": "Spots on tomato leaves",
        "कीड नियंत्रण कसे करावे": "How to control pests",
        "सेंद्रिय शेती": "Organic farming",
        "नमस्कार": "Hello",
        "धन्यवाद": "Thank you",
    },
    "en_to_hi": {
        "your crop appears healthy": "आपकी फसल स्वस्थ दिखती है",
        "remove infected leaves": "संक्रमित पत्तियाँ हटाएं",
        "spray fungicide": "फफूंदनाशक छिड़कें",
        "crop rotation": "फसल चक्र अपनाएं",
        "neem oil spray": "नीम तेल का छिड़काव",
        "hello": "नमस्ते",
    },
    "en_to_mr": {
        "your crop appears healthy": "तुमचे पीक निरोगी दिसते",
        "remove infected leaves": "संक्रमित पाने काढा",
        "spray fungicide": "बुरशीनाशक फवारा",
        "crop rotation": "पीक फेरपालट करा",
        "neem oil spray": "कडुनिंबाच्या तेलाचा फवारा",
        "hello": "नमस्कार",
    },
}


def _fallback_translate(text: str, source_lang: str, target_lang: str) -> str:
    """Translate using built-in dictionary. Returns original if no match."""
    if source_lang == target_lang:
        return text

    dict_key = f"{source_lang}_to_{target_lang}"
    dictionary = _TRANSLATIONS.get(dict_key, {})

    text_lower = text.strip().lower()
    for src, tgt in dictionary.items():
        if src.lower() == text_lower:
            return tgt

    result = text
    for src, tgt in dictionary.items():
        if src.lower() in text_lower:
            result = tgt
            break

    return result


async def translate(text: str, source_lang: str, target_lang: str) -> str:
    """
    Translate text between en, hi, mr.
    Tries Gemini LLM first, falls back to dictionary.
    """
    if source_lang == target_lang or not text.strip():
        return text

    lang_names = {"en": "English", "hi": "Hindi", "mr": "Marathi"}
    src_name = lang_names.get(source_lang, source_lang)
    tgt_name = lang_names.get(target_lang, target_lang)

    system_prompt = (
        f"You are a translator. Translate the following text from {src_name} "
        f"to {tgt_name}. Keep it simple and farmer-friendly. "
        "Only return the translated text, nothing else."
    )

    llm_response = await _call_gemini(system_prompt, text)
    if llm_response:
        return llm_response.strip()

    return _fallback_translate(text, source_lang, target_lang)
