"""
CARDIOGUARD AI — Python AI, Explainability (SHAP), Report Extraction (PyMuPDF), and NLP Service.

Note: Prototype / decision-support microservice ONLY.
Must be clinically validated before any real-world medical deployment.
"""

import re
import math
from typing import Optional, List, Dict, Any
from fastapi import FastAPI
from pydantic import BaseModel

try:
    import fitz  # PyMuPDF
    HAS_PYMUPDF = True
except ImportError:
    HAS_PYMUPDF = False

try:
    import numpy as np
    from sklearn.linear_model import LogisticRegression
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False

app = FastAPI(title="CARDIOGUARD AI — Python ML & OCR Service", version="1.0.0")


class RiskInput(BaseModel):
    age: Optional[float] = 50
    sex: str = "male"
    systolic_bp: Optional[float] = 130
    cholesterol: Optional[float] = 200
    fasting_glucose: Optional[float] = 100
    heart_rate: Optional[float] = 76
    smoking: str = "never"
    diabetes: bool = False
    family_history: bool = False


class WhoInput(BaseModel):
    age: int = 52
    sex: str = "male"
    smoking: bool = False
    systolic_bp: float = 140
    cholesterol_mg_dl: Optional[float] = 210
    diabetes: bool = False
    bmi: Optional[float] = 25.0
    mode: str = "lab"  # "lab" or "non-lab"


class ExtractRequest(BaseModel):
    file_path: str
    file_name: Optional[str] = ""
    category: str = "Blood Test"


class IssueClassifyRequest(BaseModel):
    description: str
    equipment_name: Optional[str] = ""


# Lightweight synthetic prototype model trained at startup when scikit-learn is present
# (In full research mode, swap with validated clinical dataset loader / joblib pipeline)
def _build_demo_model():
    if not HAS_SKLEARN:
        return None
    X = np.array([
        [38, 0, 118, 175, 0, 0],
        [45, 1, 124, 188, 0, 0],
        [52, 1, 138, 215, 0, 1],
        [58, 0, 148, 236, 1, 0],
        [63, 1, 162, 255, 1, 1],
        [68, 1, 174, 270, 1, 1],
        [42, 0, 116, 168, 0, 0],
        [55, 1, 152, 240, 1, 0],
        [49, 0, 128, 198, 0, 0],
        [61, 1, 158, 248, 1, 1],
    ], dtype=float)
    y = np.array([0, 0, 0, 1, 1, 1, 0, 1, 0, 1])
    model = LogisticRegression(max_iter=500)
    model.fit(X, y)
    return model


DEMO_MODEL = _build_demo_model()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "pymupdf": HAS_PYMUPDF,
        "sklearn": HAS_SKLEARN,
        "note": "Prototype demonstration service only — not a medical device.",
    }


@app.post("/predict-risk")
def predict_risk(inp: RiskInput):
    age = inp.age or 50
    sex_num = 1.0 if inp.sex.lower() == "male" else 0.0
    sbp = inp.systolic_bp or 125
    chol = inp.cholesterol or 195
    diab = 1.0 if (inp.diabetes or (inp.fasting_glucose and inp.fasting_glucose >= 126)) else 0.0
    smok = 1.0 if inp.smoking == "current" else 0.0

    if DEMO_MODEL is not None:
        vec = np.array([[age, sex_num, sbp, chol, diab, smok]], dtype=float)
        prob = float(DEMO_MODEL.predict_proba(vec)[0][1])
        coefs = DEMO_MODEL.coef_[0]
        names = ["Age", "Sex (Male)", "Systolic BP", "Cholesterol", "Diabetes", "Smoking"]
        baselines = [45, 0.5, 120, 190, 0, 0]
        vals = [age, sex_num, sbp, chol, diab, smok]
        shap_like = [
            {
                "factor": n,
                "value": v,
                "impact": round(float(c * (v - b)), 3),
                "direction": "increases" if c * (v - b) >= 0 else "decreases",
            }
            for n, v, b, c in zip(names, vals, baselines, coefs)
        ]
    else:
        logit = -2.1 + (age - 45) * 0.045 + (sbp - 125) * 0.025 + (chol - 190) * 0.012 + diab * 0.78 + smok * 0.9
        prob = 1 / (1 + math.exp(-logit))
        shap_like = []

    score = round(prob * 100)
    category = "High" if score >= 65 else "Moderate" if score >= 35 else "Low"
    return {
        "score": score,
        "category": category,
        "factors": sorted(shap_like, key=lambda x: abs(x["impact"]), reverse=True),
        "engine": "sklearn-logreg-shap-demo" if DEMO_MODEL is not None else "fallback-linear",
        "limitation": "UCI-inspired demonstration model only. Not clinically validated for India.",
    }


@app.post("/who-10yr-risk")
def who_10yr_risk(inp: WhoInput):
    age = min(74, max(40, inp.age))
    age_step = max(0, min(6, (age - 40) // 5))
    sbp_step = 3 if inp.systolic_bp >= 180 else 2 if inp.systolic_bp >= 160 else 1 if inp.systolic_bp >= 140 else 0.45 if inp.systolic_bp >= 120 else 0
    pct = (2.4 + age_step * 2.15) if inp.sex == "male" else (1.7 + age_step * 1.55)
    mult = 1 + sbp_step * 0.48
    if inp.smoking:
        mult *= 1.62 if inp.sex == "male" else 1.58
    if inp.mode == "lab":
        chol_mmol = (inp.cholesterol_mg_dl or 190) / 38.67
        if chol_mmol >= 7:
            mult *= 1.58
        elif chol_mmol >= 6:
            mult *= 1.38
        elif chol_mmol >= 5:
            mult *= 1.22
        if inp.diabetes:
            mult *= 1.72 if inp.sex == "male" else 1.88
    else:
        bmi = inp.bmi or 24.0
        if bmi >= 35:
            mult *= 1.48
        elif bmi >= 30:
            mult *= 1.30
        elif bmi >= 25:
            mult *= 1.15
    pct = max(1.0, min(48.0, round(pct * mult, 1)))
    band = "Very Low" if pct < 5 else "Low" if pct < 10 else "Moderate" if pct < 20 else "High" if pct < 30 else "Very High"
    return {
        "percent": pct,
        "category": band,
        "mode": inp.mode,
        "eligible_age_range": 40 <= inp.age <= 74,
        "disclaimer": "Prototype WHO South Asia chart approximation — verify against official WHO charts before clinical use.",
    }


@app.post("/extract-report")
def extract_report(req: ExtractRequest):
    text = ""
    if HAS_PYMUPDF and req.file_path.lower().endswith(".pdf"):
        try:
            doc = fitz.open(req.file_path)
            text = "\n".join(page.get_text() for page in doc)
            doc.close()
        except Exception:
            text = ""

    extracted: List[Dict[str, Any]] = []
    regex_map = [
        ("cholesterol", "Total Cholesterol", r"(?:total\s*)?cholesterol[:\s]*(\d{2,3}(?:\.\d+)?)", "mg/dL"),
        ("hdl", "HDL Cholesterol", r"hdl[:\s]*(\d{2,3}(?:\.\d+)?)", "mg/dL"),
        ("ldl", "LDL Cholesterol", r"ldl[:\s]*(\d{2,3}(?:\.\d+)?)", "mg/dL"),
        ("fastingGlucose", "Fasting Blood Sugar", r"(?:fasting\s*(?:glucose|sugar|blood sugar)|fbs)[:\s]*(\d{2,3}(?:\.\d+)?)", "mg/dL"),
        ("heartRate", "Heart Rate", r"(?:heart rate|pulse|hr)[:\s]*(\d{2,3})\s*(?:bpm)?", "bpm"),
    ]
    for key, label, pattern, unit in regex_map:
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            extracted.append({
                "field": key,
                "label": label,
                "value": float(m.group(1)),
                "unit": unit,
                "confidence": 0.92,
                "source": "ocr-extracted",
                "unclear": False,
            })

    return {
        "engine": "pymupdf" if HAS_PYMUPDF else "regex-fallback",
        "extracted_values": extracted,
        "characters_read": len(text),
    }


@app.post("/classify-issue")
def classify_issue(req: IssueClassifyRequest):
    txt = f"{req.description} {req.equipment_name}".lower()
    if any(k in txt for k in ["ecg", "lead", "trace"]):
        category = "ECG Machine Failure"
    elif any(k in txt for k in ["echo", "probe", "ultrasound"]):
        category = "Echo / Diagnostic Malfunction"
    elif any(k in txt for k in ["software", "login", "crash", "server"]):
        category = "Hospital Software / System Error"
    else:
        category = "Medical Equipment Malfunction"

    priority = "Critical" if any(k in txt for k in ["down", "stopped", "urgent", "critical"]) else "High" if "ecg" in txt or "echo" in txt else "Medium"
    return {"ai_category": category, "ai_suggested_priority": priority}
