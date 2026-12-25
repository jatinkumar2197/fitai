import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

import main
from plans import MEALS, TRAINING

client = TestClient(main.app)
profile = dict(age=20, height=170, weight=65)
diet = dict(**profile, gender="male", activity_level="moderately_active", diet_goal="maintenance")
workout = dict(**profile, available_days=3, equipment="none", fitness_goal="endurance", fitness_level="beginner")


def rows(fields, count):
    return json.dumps([{key: f"example {i}" for key in fields} for i in range(count)])


class FitAITests(unittest.TestCase):
    def test_measurements(self):
        data = dict(**profile, gender="male")
        self.assertEqual(client.post("/api/bmi", json=data).json()["bmi"], 22.5)
        for key in ("age", "height", "weight"):
            self.assertEqual(client.post("/api/bmi", json={**data, key: 0}).status_code, 422)

    @patch("main.call_ai", new_callable=AsyncMock)
    def test_complete_plans(self, mock):
        for route, data, fields, count in [("diet", diet, MEALS, 7), ("workout", workout, TRAINING, 3)]:
            mock.return_value = rows(fields, count)
            result = client.post("/api/" + route, json=data).json()
            self.assertEqual(result["source"], "ai")
            self.assertEqual(result[route + "_plan"].count("## Day "), count)

    @patch("main.call_ai", new_callable=AsyncMock)
    def test_retry(self, mock):
        mock.side_effect = [rows(TRAINING, 2), rows(TRAINING, 3)]
        result = client.post("/api/workout", json=workout).json()
        self.assertEqual(result["source"], "ai")
        self.assertIn("## Day 3", result["workout_plan"])

    @patch("main.call_ai", new_callable=AsyncMock)
    def test_empty_or_incomplete_meals(self, mock):
        for raw in ["", "[]", rows(MEALS, 6), rows(MEALS[:-1], 7), "invalid"]:
            mock.return_value = raw
            response = client.post("/api/diet", json=diet).json()
            self.assertEqual(response["source"], "sample")
            self.assertEqual(response["diet_plan"].count("## Day "), 7)
            self.assertEqual(response["nutrition_profile"]["target_calories"], 2575)

    @patch("main.OPENROUTER_API_KEY", None)
    def test_no_provider(self):
        for n in range(1, 8):
            plan = client.post("/api/workout", json={**workout, "available_days": n}).json()
            self.assertEqual(plan["source"], "sample")
            self.assertEqual(plan["workout_plan"].count("## Day "), n)
        for endpoint, data in [
            ("diet", {**diet, "allergies": "soy"}),
            ("diet", {**diet, "dietary_restrictions": "gluten free"}),
            ("workout", {**workout, "health_conditions": "knee pain"}),
            ("chat", {"message": "hello"}),
        ]:
            self.assertEqual(client.post("/api/" + endpoint, json=data).status_code, 503)

    @patch("main.OPENROUTER_API_KEY", "test")
    @patch("httpx.AsyncClient")
    def test_provider(self, factory):
        mock = factory.return_value.__aenter__.return_value.post
        for reason, text, status in [("length", "cut", 503), ("stop", "", 503), ("stop", "hello", 200)]:
            mock.return_value = httpx.Response(200, request=httpx.Request("POST", main.OPENROUTER_URL),
                json={"choices": [{"finish_reason": reason, "message": {"content": text}}]})
            self.assertEqual(client.post("/api/chat", json={"message": "hello"}).status_code, status)
