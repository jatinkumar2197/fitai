import json
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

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

    @patch("main.GEMINI_API_KEY", None)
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

    @patch("main.GEMINI_API_KEY", "fake-private-key")
    @patch("httpx.AsyncClient")
    def test_gemini_chat(self, factory):
        mock = factory.return_value.__aenter__.return_value.post
        for reason, text, status in [
            ("MAX_TOKENS", "cut", 503), ("SAFETY", "blocked", 503),
            ("STOP", "", 503), ("STOP", "hello", 200),
        ]:
            mock.return_value = self.gemini_response(reason, text)
            response = client.post("/api/chat", json={"message": "hello"})
            self.assertEqual(response.status_code, status)
        self.assertEqual(response.json()["response"], "hello")
        url = mock.call_args.args[0]
        self.assertEqual(url, f"https://generativelanguage.googleapis.com/v1beta/models/{main.MODEL}:generateContent")
        self.assertEqual(mock.call_args.kwargs["headers"], {"x-goog-api-key": "fake-private-key"})
        data = mock.call_args.kwargs["json"]
        self.assertIn("hello", data["contents"][0]["parts"][0]["text"])
        self.assertNotIn("responseJsonSchema", data["generationConfig"])
        health = client.get("/health")
        self.assertTrue(health.json()["ai_configured"])
        self.assertEqual(health.json()["provider"], "gemini")
        self.assertNotIn("fake-private-key", health.text)

    @staticmethod
    def gemini_response(reason, text):
        parts = [{"thought": True, "text": "private"}, {"text": text}]
        return httpx.Response(200, request=httpx.Request("POST", main.GEMINI_URL),
            json={"candidates": [{"finishReason": reason, "content": {"parts": parts}}]})

    @patch("main.GEMINI_API_KEY", "test")
    @patch("httpx.AsyncClient")
    def test_gemini_plans(self, factory):
        mock = factory.return_value.__aenter__.return_value.post
        for route, data, fields, count in [("diet", diet, MEALS, 7), ("workout", workout, TRAINING, 3)]:
            mock.return_value = self.gemini_response("STOP", rows(fields, count))
            result = client.post("/api/" + route, json=data).json()
            self.assertEqual(result["source"], "ai")
            config = mock.call_args.kwargs["json"]["generationConfig"]
            self.assertEqual(config["responseMimeType"], "application/json")
            self.assertEqual(config["responseJsonSchema"]["maxItems"], count)
            self.assertEqual(config["responseJsonSchema"]["items"]["required"], list(fields))

    @patch("main.GEMINI_API_KEY", "test")
    @patch("httpx.AsyncClient")
    def test_gemini_errors(self, factory):
        mock = factory.return_value.__aenter__.return_value.post
        for code in (200, 400, 403, 429, 503):
            mock.return_value = httpx.Response(code, request=httpx.Request("POST", main.GEMINI_URL),
                json={"error": "private provider detail"})
            result = client.post("/api/chat", json={"message": "hello"})
            self.assertEqual(result.status_code, 503)
            self.assertNotIn("private provider detail", result.text)
            self.assertEqual(client.post("/api/diet", json=diet).json()["source"], "sample")

    @patch("main.GEMINI_API_KEY", "test")
    @patch("httpx.AsyncClient")
    def test_stream_with_context(self, factory):
        upstream = MagicMock()
        factory.return_value.__aenter__.return_value.stream = upstream
        response = MagicMock()
        upstream.return_value.__aenter__.return_value = response
        async def lines():
            yield ""
            for part in [{"thought": True, "text": "hidden"}, {"text": "Try "}, {"text": "rowing."}]:
                yield "data: " + json.dumps({"candidates": [{"content": {"parts": [part]}}]})
            yield 'data: {"candidates":[{"finishReason":"STOP"}]}'
        response.aiter_lines = lines
        result = client.post("/api/chat", json={
            "message": "What else?", "stream": True, "style": "quick",
            "history": [{"role": "user", "content": "Cardio?"}, {"role": "assistant", "content": "Walk."}],
            "image": "data:image/jpeg;base64,/9j/AA==",
        })
        self.assertEqual([json.loads(line) for line in result.text.splitlines()],
                         [{"text": "Try "}, {"text": "rowing."}, {"done": True}])
        sent = upstream.call_args.kwargs["json"]["contents"]
        self.assertEqual([t["role"] for t in sent], ["user", "model", "user"])
        self.assertEqual(sent[-1]["parts"][0]["inlineData"]["mimeType"], "image/jpeg")

    @patch("main.GEMINI_API_KEY", "test")
    @patch("httpx.AsyncClient")
    def test_stream_interrupted(self, factory):
        response = MagicMock()
        stream = MagicMock()
        stream.return_value.__aenter__.return_value = response
        factory.return_value.__aenter__.return_value.stream = stream
        async def lines():
            yield 'data: {"candidates":[{"finishReason":"MAX_TOKENS"}]}'
        response.aiter_lines = lines
        result = client.post("/api/chat", json={"message": "Hi", "stream": True})
        self.assertIn("error", result.json())

    def test_chat_validation(self):
        for invalid in [{"image": "invalid"}, {"image": "data:image/jpeg;base64,abc"},
                        {"style": "other"}, {"history": [{"role": "system", "content": "hello"}]}]:
            self.assertEqual(client.post("/api/chat", json={"message": "Hi", **invalid}).status_code, 422)
