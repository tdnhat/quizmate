"""Offline stand-in for quizmate-ai-service, used only for local development.

Implements POST /api/quiz with the same request/response shape as the real
FastAPI + Gemini service, but returns placeholder questions without calling
any external API. Standard library only.

When QUIZMATE_AI_API_KEY and QUIZMATE_AI_SECRET_KEY are set it checks requests
the way the real service should: X-Api-Key must match, X-Timestamp must be
within TIME_TOLERANCE seconds, and X-HMAC-Signature must be the upper-case hex
HMAC-SHA256 of "{timestamp}.{raw body}" with the secret. Otherwise it answers 401.
"""

import hashlib
import hmac
import json
import os
import random
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8000
API_KEY = os.environ.get("QUIZMATE_AI_API_KEY")
SECRET_KEY = os.environ.get("QUIZMATE_AI_SECRET_KEY")
TIME_TOLERANCE = 300  # seconds
DIFFICULTY_TIME = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}


def build_quiz(req: dict) -> dict:
    title = str(req.get("title") or "Sample quiz").strip()
    difficulty = req.get("difficulty") or "Beginner"
    count = max(1, min(int(req.get("num_questions") or 5), 50))
    with_explanations = bool(req.get("include_explanations"))
    rng = random.Random(f"{title}:{difficulty}:{count}")

    context = " / ".join(str(req[key]) for key in (
        "curriculum_name", "grade_name", "subject_name", "topic_name"
    ) if req.get(key))
    levels = ("Remember", "Understand", "Apply", "Analyze")
    questions = []
    for i in range(1, count + 1):
        correct = rng.randrange(4)
        questions.append({
            "text": f"[Mock] {title} - question {i}?",
            "questionType": "SingleChoice",
            "cognitiveLevel": levels[(i - 1) % len(levels)],
            "points": 1,
            "imageUrl": None,
            "explanation": f"Option {chr(65 + correct)} is correct (mock data)." if with_explanations else None,
            "answers": [
                {
                    "text": f"Option {chr(65 + j)}",
                    "isCorrect": j == correct,
                    "explanation": None,
                }
                for j in range(4)
            ],
        })

    return {
        "title": title,
        "description": f"Mock quiz about {title} ({context}).",
        "difficulty": difficulty,
        "subjectId": req.get("subject_id") or "",
        "timeMinutes": count * DIFFICULTY_TIME.get(difficulty, 1),
        "passingScore": 70,
        "tags": ["mock"],
        "questions": questions,
    }


def is_signed(headers, body: bytes) -> bool:
    if not (API_KEY and SECRET_KEY):
        return True
    api_key = headers.get("X-Api-Key")
    timestamp = headers.get("X-Timestamp")
    signature = headers.get("X-HMAC-Signature")
    if not (api_key and timestamp and signature) or not hmac.compare_digest(api_key, API_KEY):
        return False
    try:
        if abs(time.time() - int(timestamp)) > TIME_TOLERANCE:
            return False
    except ValueError:
        return False
    message = f"{timestamp}.".encode() + body
    expected = hmac.new(SECRET_KEY.encode(), message, hashlib.sha256).hexdigest().upper()
    return hmac.compare_digest(expected, signature.upper())


class Handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: dict) -> None:
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ("/", "/health"):
            self._send(200, {"status": "ok", "mock": True})
        else:
            self._send(404, {"detail": "Not found"})

    def do_POST(self):
        if self.path != "/api/quiz":
            self._send(404, {"detail": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            body = self.rfile.read(length)
            if not is_signed(self.headers, body):
                self._send(401, {"detail": "Invalid signature"})
                return
            req = json.loads(body or b"{}")
            self._send(200, build_quiz(req))
        except (ValueError, TypeError) as exc:
            self._send(400, {"detail": str(exc)})


if __name__ == "__main__":
    print(f"Mock AI service listening on :{PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
