# Optional FastAPI workload service

The learner-facing MVP uses Next.js server routes for authenticated Gemini calls and Firebase client SDK operations for user-owned Firestore/Storage data.

This FastAPI service is retained as a separate workload boundary for future isolated code execution, scheduled processing, licensed provider integrations and heavier analytics. Do not expose arbitrary code execution through this service without a dedicated sandbox, resource limits and network isolation.

## Local setup

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health check: http://localhost:8000/health
