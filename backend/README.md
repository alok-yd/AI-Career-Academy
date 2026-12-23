# FastAPI backend foundation

## Local setup

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health check: http://localhost:8000/health

This is the API foundation only. Authentication, database migrations, domain endpoints and Gemini orchestration are planned follow-on work. Do not treat the health endpoint as proof that production services are configured.
