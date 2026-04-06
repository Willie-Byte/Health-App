from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health, intake, auth
from app.db.session import Base, engine
import app.db.base  # makes sure all models are registered

app = FastAPI(title="Lab Ingestion Backend")


# ----------------------------- DATABASE SETUP -----------------------------
Base.metadata.create_all(bind=engine)


# ----------------------------- CORS CONFIG -----------------------------
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------- ROUTES -----------------------------
app.include_router(health.router, prefix="/health", tags=["Health"])
app.include_router(intake.router, prefix="/intake", tags=["Intake"])
app.include_router(auth.router, prefix="/auth", tags=["Auth"])


# ----------------------------- ROOT -----------------------------
@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "lab-ingestion-backend"
    }