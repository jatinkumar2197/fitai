import asyncio
import logging
import os
import re
from typing import Optional, List

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

if __package__:
    from .plans import MEALS, TRAINING, instructions, parse_days, sample_meals, sample_workout
else:
    from plans import MEALS, TRAINING, instructions, parse_days, sample_meals, sample_workout

load_dotenv()

app = FastAPI(title="FitAI Backend", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash-lite"
if not re.fullmatch(r"gemini-[A-Za-z0-9._-]+", MODEL):
    raise ValueError("GEMINI_MODEL must be a Gemini model ID without the models/ prefix")
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
logger = logging.getLogger(__name__)


class AIUnavailable(Exception):
    pass


async def call_ai(system_prompt: str, user_message: str, *, tokens=1800, fields=None, days=None) -> str:
    if not GEMINI_API_KEY:
        raise AIUnavailable
    config = {"maxOutputTokens": tokens}
    if fields:
        # Allow an empty array when the requested restrictions cannot be satisfied.
        config.update({
            "responseMimeType": "application/json",
            "responseJsonSchema": {
                "type": "array",
                "maxItems": days,
                "items": {
                    "type": "object",
                    "properties": {field: {"type": "string"} for field in fields},
                    "required": list(fields),
                    "additionalProperties": False,
                },
            },
        })
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_message}]}],
        "generationConfig": config,
    }
    try:
        async with httpx.AsyncClient(timeout=40.0) as client:
            result = await client.post(GEMINI_URL, headers={"x-goog-api-key": GEMINI_API_KEY}, json=body)
            result.raise_for_status()
            candidate = result.json()["candidates"][0]
            if candidate.get("finishReason") != "STOP":
                raise AIUnavailable
            content = "".join(
                part["text"] for part in candidate["content"]["parts"]
                if not part.get("thought") and isinstance(part.get("text"), str)
            ).strip()
            if not content:
                raise AIUnavailable
            return content
    except httpx.HTTPStatusError as exc:
        logger.warning("Gemini returned HTTP %d", exc.response.status_code)
        raise AIUnavailable from exc
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError, AttributeError) as exc:
        logger.warning("Gemini request failed (%s)", type(exc).__name__)
        raise AIUnavailable from exc


async def weekly_plan(prompt, profile, count, fields, sample):
    async def attempt():
        raw = await call_ai(
            prompt + " " + instructions(count, fields), profile,
            tokens=5000, fields=fields, days=count,
        )
        return parse_days(raw, count, fields)

    # Retry bad or incomplete output within one overall deadline.
    for timeout in (32, 16):
        try:
            return await asyncio.wait_for(attempt(), timeout), "ai"
        except (AIUnavailable, asyncio.TimeoutError):
            break
        except ValueError:
            continue
    if sample is None:
        raise HTTPException(503, "No complete plan matched your constraints. Please try again later.")
    return sample(), "sample"


class Measurements(BaseModel):
    age: int = Field(ge=10, le=100)
    weight: float = Field(ge=20, le=500, allow_inf_nan=False)
    height: float = Field(ge=100, le=250, allow_inf_nan=False)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=3000)
    history: Optional[List[dict]] = Field(default_factory=list, max_length=10)
    user_profile: Optional[dict] = None


class WorkoutRequest(Measurements):
    fitness_goal: str
    fitness_level: str
    available_days: int = Field(ge=1, le=7)
    equipment: str
    health_conditions: Optional[str] = Field("", max_length=500)
    workout_duration: int = Field(45, ge=15, le=90)


class DietRequest(Measurements):
    gender: str
    activity_level: str
    diet_goal: str
    dietary_restrictions: Optional[str] = Field("", max_length=500)
    allergies: Optional[str] = Field("", max_length=500)


class BMIRequest(Measurements):
    gender: str


@app.get("/")
def root():
    return {"status": "FitAI API is running", "version": app.version}

@app.get("/health")
def health():
    return {
        "status": "healthy", "version": app.version, "provider": "gemini",
        "model": MODEL, "ai_configured": bool(GEMINI_API_KEY),
    }


@app.post("/api/chat")
async def chat(req: ChatRequest):
    profile_context = ""
    if req.user_profile:
        p = req.user_profile
        profile_context = f"""
User Profile:
- Name: {p.get('name', 'User')}
- Age: {p.get('age', 'Not specified')}
- Weight: {p.get('weight', 'Not specified')} kg
- Height: {p.get('height', 'Not specified')} cm
- Goal: {p.get('goal', 'General fitness')}
- Fitness level: {p.get('level', 'Beginner')}
"""

    system_prompt = f"""You are FitAI, an expert AI personal trainer and nutritionist for students.
You are friendly, motivating, and science-based. You provide specific, actionable advice.
Always be encouraging and adapt advice to the student lifestyle (limited time, budget, equipment).
{profile_context}
Keep responses concise (under 300 words), structured with bullet points when helpful.
Never recommend anything potentially dangerous. Always suggest consulting a doctor for medical concerns."""

    history_text = ""
    if req.history:
        for msg in req.history[-6:]:
            role = "User" if msg.get("role") == "user" else "FitAI"
            history_text += f"{role}: {msg.get('content', '')}\n"

    full_message = f"{history_text}User: {req.message}"

    try:
        reply = await call_ai(system_prompt, full_message)
        return {"response": reply, "status": "success"}
    except AIUnavailable:
        raise HTTPException(503, "AI Coach is temporarily unavailable. Please try again later.")


@app.post("/api/workout")
async def generate_workout(req: WorkoutRequest):
    prompt = ("Create a weekly student workout. Include exercise names, sets and reps or times, "
              "rest intervals and form cues. Use only available equipment. Include recovery days as needed.")
    sample = None
    if not (req.health_conditions or "").strip() and req.age >= 18:
        sample = lambda: sample_workout(req.available_days, req.workout_duration, req.fitness_goal)
    plan, source = await weekly_plan(prompt, req.model_dump_json(), req.available_days, TRAINING, sample)
    return {"workout_plan": plan, "source": source, "status": "success"}


@app.post("/api/diet")
async def generate_diet(req: DietRequest):
    if req.gender.lower() == "male":
        bmr = 88.362 + (13.397 * req.weight) + (4.799 * req.height) - (5.677 * req.age)
    else:
        bmr = 447.593 + (9.247 * req.weight) + (3.098 * req.height) - (4.330 * req.age)

    activity_multipliers = {
        "sedentary": 1.2,
        "lightly_active": 1.375,
        "moderately_active": 1.55,
        "very_active": 1.725,
        "extra_active": 1.9,
    }
    tdee = bmr * activity_multipliers.get(req.activity_level, 1.375)

    if req.diet_goal == "weight_loss":
        target_calories = tdee - 400
    elif req.diet_goal == "muscle_gain":
        target_calories = tdee + 300
    else:
        target_calories = tdee

    prompt = (f"Create an affordable, varied student meal plan for about {round(target_calories)} kcal "
              "per day. Include portions in each meal. Exclude allergens and respect dietary restrictions.")
    sample = None
    if not (req.allergies or "").strip() and (req.dietary_restrictions or "").strip().lower() in {
        "", "vegan", "vegetarian"
    } and req.age >= 18:
        sample = sample_meals
    plan, source = await weekly_plan(prompt, req.model_dump_json(), 7, MEALS, sample)
    return {
        "diet_plan": plan,
        "source": source,
        "nutrition_profile": {
            "bmr": round(bmr),
            "tdee": round(tdee),
            "target_calories": round(target_calories),
        },
        "status": "success",
    }


@app.post("/api/bmi")
async def calculate_bmi(req: BMIRequest):
    height_m = req.height / 100
    bmi = round(req.weight / (height_m ** 2), 1)

    if bmi < 18.5:
        category = "Underweight"
        color = "blue"
        advice = "You are below healthy weight. Focus on nutrient-dense foods and strength training to build muscle mass."
    elif bmi < 25:
        category = "Normal weight"
        color = "green"
        advice = "Great job! You're in the healthy BMI range. Maintain with balanced diet and regular exercise."
    elif bmi < 30:
        category = "Overweight"
        color = "yellow"
        advice = "Slightly above healthy range. A combination of cardio, strength training, and mindful eating can help."
    else:
        category = "Obese"
        color = "red"
        advice = "Consider consulting a healthcare provider. Start with low-impact exercise and dietary changes."

    height_m = req.height / 100
    ideal_min = round(18.5 * (height_m ** 2), 1)
    ideal_max = round(24.9 * (height_m ** 2), 1)

    if req.gender.lower() == "male":
        body_fat = round(max(0, 1.20 * bmi + 0.23 * req.age - 16.2), 1)
    else:
        body_fat = round(max(0, 1.20 * bmi + 0.23 * req.age - 5.4), 1)

    return {
        "bmi": bmi,
        "category": category,
        "color": color,
        "advice": advice,
        "ideal_weight_range": {"min": ideal_min, "max": ideal_max},
        "estimated_body_fat": body_fat,
        "status": "success",
    }