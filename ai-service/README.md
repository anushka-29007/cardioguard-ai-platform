# CARDIOGUARD AI — Python AI / ML & Report Extraction Microservice

This optional FastAPI service powers:
- **Scikit-learn** preliminary heart-risk classification + SHAP-style factor explanations (`/predict-risk`)
- **WHO South Asia 10-Year CVD Risk** calculation (`/who-10yr-risk`)
- **PyMuPDF (`fitz`)** PDF medical report text & value extraction (`/extract-report`)
- **NLP equipment issue classifier** (`/classify-issue`)

## Run Locally
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

> Note: The Node.js backend automatically connects to `http://127.0.0.1:8000` when this service is running and seamlessly falls back to its built-in deterministic prototype engines when offline.
