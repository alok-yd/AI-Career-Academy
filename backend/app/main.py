from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AI Career Academy API",
    version="0.1.0",
    description="API foundation for the AI Career Academy platform.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-career-academy-api"}

@app.get("/api/v1")
async def api_root():
    return {
        "name": "AI Career Academy API",
        "version": "v1",
        "modules": ["careers", "curriculum", "learning", "assessments", "ai"],
    }
