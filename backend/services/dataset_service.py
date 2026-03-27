import json
import os
from pathlib import Path

DATA_DIR = Path(__file__).parent.parent / "data"
DATASET_FILE = DATA_DIR / "fertilizer_dataset.json"

fertilizer_data = {}

def _load_dataset():
    global fertilizer_data
    if not fertilizer_data:
        try:
            with open(DATASET_FILE, "r", encoding="utf-8") as f:
                fertilizer_data = json.load(f)
        except Exception as e:
            print(f"Error loading dataset: {e}")
            fertilizer_data = {"diseases": {}, "fertilizers": {}}

def calculate_fertilizer_score(fertilizer: dict) -> float:
    """
    Recommend BEST fertilizer based on: low cost + high eco + high availability.
    We normalize cost (assuming max ~500) so lower is better.
    """
    cost = fertilizer.get("cost", 300)
    eco = fertilizer.get("eco_score", 5.0)
    avail = fertilizer.get("availability", 5.0)
    
    # Score formula: (Eco * 2) + Available - (Cost / 50)
    # Higher is better
    score = (eco * 2.0) + avail - (cost / 50.0)
    return score

def get_disease_data(disease_name: str) -> dict:
    """
    Extract causes, prevention, and fertilizers for a given disease.
    """
    _load_dataset()
    
    # Normalize disease name
    query = disease_name.lower().strip()
    disease_info = None
    
    # Simple matching
    for d_name, d_info in fertilizer_data.get("diseases", {}).items():
        if d_name in query or query in d_name:
            disease_info = d_info
            break
            
    if not disease_info:
        # Fallback to general healthy or default
        disease_info = fertilizer_data.get("diseases", {}).get("healthy", {})
        
    recommended_fertilizers = []
    for f_id in disease_info.get("recommended_fertilizers", []):
        f_data = fertilizer_data.get("fertilizers", {}).get(f_id)
        if f_data:
            f_copy = dict(f_data)
            f_copy["id"] = f_id
            f_copy["score"] = calculate_fertilizer_score(f_copy)
            recommended_fertilizers.append(f_copy)
            
    # Sort fertilizers by score descending
    recommended_fertilizers.sort(key=lambda x: x["score"], reverse=True)
    
    if recommended_fertilizers:
        recommended_fertilizers[0]["is_best"] = True
        
    return {
        "causes": disease_info.get("causes", []),
        "prevention": disease_info.get("prevention", []),
        "fertilizers": recommended_fertilizers
    }

