from __future__ import annotations

import os
import smtplib
import ssl
from email.message import EmailMessage
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "tuned_lr_rsi_risk_model.joblib"
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"


def load_local_env() -> None:
    """Load simple KEY=VALUE pairs for local development without extra dependencies."""
    if not ENV_PATH.exists():
        return
    for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_local_env()


class PredictionInput(BaseModel):
    email: str | None = Field(default=None, max_length=254)
    age: float = Field(ge=16, le=100)
    dailySittingHours: float = Field(ge=0, le=24)
    breakCountPerDay: float = Field(ge=0, le=100)
    yearsExperience: float = Field(ge=0, le=80)
    sleepHours: float = Field(ge=0, le=24)
    typingHoursPerDay: float = Field(ge=0, le=24)
    painLevel: float = Field(ge=0, le=10)
    gender: str
    posture: str
    keyboardType: str
    deviceType: str
    doesStretching: str
    jobRole: str


class PredictionOutput(BaseModel):
    riskLevel: str
    confidence: float
    probabilities: dict[str, float]
    modelName: str
    emailStatus: str


def send_prediction_email(recipient: str | None, result: PredictionOutput) -> str:
    """Send the completed prediction through an SMTP account configured in env vars."""
    if not recipient:
        return "not_requested"
    if "@" not in recipient or recipient.startswith("@") or recipient.endswith("@"):
        return "invalid_email"

    host = os.getenv("SMTP_HOST")
    sender = os.getenv("EMAIL_FROM")
    if not host or not sender:
        return "not_configured"

    message = EmailMessage()
    message["Subject"] = "Your Programmer RSI Risk Result"
    message["From"] = sender
    message["To"] = recipient
    high_probability = result.probabilities.get("High", 0) * 100
    message.set_content(
        "Programmer RSI Risk Prediction\n\n"
        f"Risk level: {result.riskLevel}\n"
        f"High-risk probability: {high_probability:.1f}%\n"
        f"Model confidence: {result.confidence * 100:.1f}%\n\n"
        "This is an educational assessment and is not medical advice."
    )

    try:
        port = int(os.getenv("SMTP_PORT", "587"))
        with smtplib.SMTP(host, port, timeout=15) as server:
            if os.getenv("SMTP_USE_TLS", "true").lower() != "false":
                server.starttls(context=ssl.create_default_context())
            username = os.getenv("SMTP_USERNAME")
            password = os.getenv("SMTP_PASSWORD")
            if username and password:
                server.login(username, password)
            server.send_message(message)
        return "sent"
    except (OSError, smtplib.SMTPException):
        return "failed"


@lru_cache
def load_bundle() -> dict:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file is missing: {MODEL_PATH}")
    return joblib.load(MODEL_PATH)


def create_app() -> FastAPI:
    app = FastAPI(title="RSI Risk Prediction API", version="1.0.0")
    origins = [os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
    )

    @app.get("/")
    def root():
        return {"service": "RSI Risk Prediction API", "status": "ok"}

    @app.get("/health")
    def health():
        try:
            bundle = load_bundle()
            return {"status": "ok", "model": bundle.get("model_name", "RSI model")}
        except FileNotFoundError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    @app.post("/predict", response_model=PredictionOutput)
    def predict(data: PredictionInput):
        try:
            bundle = load_bundle()
        except FileNotFoundError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        row = {
            "Age": data.age,
            "DailySittingHours": data.dailySittingHours,
            "BreakCountPerDay": data.breakCountPerDay,
            "YearsExperience": data.yearsExperience,
            "SleepHours": data.sleepHours,
            "TypingHoursPerDay": data.typingHoursPerDay,
            "PainLevel": data.painLevel,
            "TypingToBreakRatio": data.typingHoursPerDay / (data.breakCountPerDay + 1),
            "SittingToBreakRatio": data.dailySittingHours / (data.breakCountPerDay + 1),
            "Gender": data.gender,
            "Posture": data.posture,
            "KeyboardType": data.keyboardType,
            "DeviceType": data.deviceType,
            "DoesStretching": data.doesStretching,
            "JobRole": data.jobRole,
        }
        frame = pd.DataFrame([row])
        model = bundle["model"]
        encoded = int(model.predict(frame)[0])
        labels = bundle["label_encoder"].inverse_transform([encoded])
        classes = bundle["label_encoder"].inverse_transform(model.classes_)
        values = model.predict_proba(frame)[0]
        probabilities = {str(label): round(float(value), 4) for label, value in zip(classes, values)}
        output = PredictionOutput(
            riskLevel=str(labels[0]),
            confidence=round(max(probabilities.values()), 4),
            probabilities=probabilities,
            modelName=bundle.get("model_name", "Tuned Logistic Regression"),
            emailStatus="pending",
        )
        output.emailStatus = send_prediction_email(data.email, output)
        return output

    return app


app = create_app()
