import os
import secrets
from contextlib import asynccontextmanager
from typing import List

import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

model = None


class EventInput(BaseModel):
    id: str
    text: str


class RecommendationRequest(BaseModel):
    profile_text: str = Field(min_length=1)
    events: List[EventInput]
    limit: int = Field(default=8, ge=1, le=20)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model

    print("Loading AI recommendation model...")

    model = SentenceTransformer(
        MODEL_NAME,
        device="cpu"
    )

    print("AI recommendation model loaded.")

    yield

    model = None


app = FastAPI(
    title="Event Recommendation AI",
    lifespan=lifespan
)


def verify_api_key(x_api_key: str | None):
    expected_key = os.getenv("AI_SERVICE_API_KEY")

    if not expected_key:
        raise HTTPException(
            status_code=500,
            detail="AI service API key is not configured."
        )

    if not x_api_key or not secrets.compare_digest(
        x_api_key,
        expected_key
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid API key."
        )


@app.get("/")
def health_check():
    return {
        "success": True,
        "message": "AI recommendation service is running."
    }


@app.post("/recommend")
def recommend_events(
    request: RecommendationRequest,
    x_api_key: str | None = Header(default=None)
):
    verify_api_key(x_api_key)

    if model is None:
        raise HTTPException(
            status_code=503,
            detail="AI model is not ready."
        )

    if not request.events:
        return {
            "success": True,
            "event_ids": []
        }

    profile_embedding = model.encode(
        request.profile_text,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    event_texts = [
        event.text for event in request.events
    ]

    event_embeddings = model.encode(
        event_texts,
        normalize_embeddings=True,
        convert_to_numpy=True,
        batch_size=32
    )

    # Semantic similarity between the user profile
    # and each candidate event.
    similarities = np.dot(
        event_embeddings,
        profile_embedding
    )

    ranked_indices = np.argsort(
        similarities
    )[::-1][:request.limit]

    recommendations = [
        request.events[int(index)].id
        for index in ranked_indices
    ]

    return {
        "success": True,
        "event_ids": recommendations
    }