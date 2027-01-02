
import os
import secrets
from contextlib import asynccontextmanager
from typing import Dict, List

import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

model = None


class EventInput(BaseModel):
    id: str
    text: str
    category: str = ""


class RecommendationRequest(BaseModel):
    profile_text: str = Field(min_length=1)
    events: List[EventInput]
    category_weights: Dict[str, float] = Field(default_factory=dict)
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

    # 1. Generate semantic similarity scores.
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

    similarities = np.dot(
        event_embeddings,
        profile_embedding
    )

    # Convert cosine similarity from [-1, 1] to [0, 1].
    semantic_scores = np.clip(
        (similarities + 1.0) / 2.0,
        0.0,
        1.0
    )

    # 2. Calculate category preference scores.
    normalized_weights = {
        category.strip().lower(): max(0.0, float(weight))
        for category, weight in request.category_weights.items()
        if category.strip()
    }

    maximum_weight = max(
        normalized_weights.values(),
        default=0.0
    )

    # 3. Combine semantic and category scores.
    final_scores = []

    for index, event in enumerate(request.events):

        category = event.category.strip().lower()

        category_weight = normalized_weights.get(
            category,
            0.0
        )

        category_score = (
            category_weight / maximum_weight
            if maximum_weight > 0
            else 0.0
        )

        if maximum_weight > 0:
            final_score = (
                semantic_scores[index] * 0.35
                + category_score * 0.65
            )
        else:
            final_score = semantic_scores[index]

        final_scores.append(final_score)

    # 4. Rank events by final score.
    ranked_indices = np.argsort(
        np.array(final_scores)
    )[::-1][:request.limit]

    recommendations = [
        request.events[int(index)].id
        for index in ranked_indices
    ]

    return {
        "success": True,
        "event_ids": recommendations
    }
