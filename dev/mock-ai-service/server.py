"""Offline stand-in for quizmate-ai-service, used only for local development.

Implements POST /api/quiz with the same request/response shape as the real
FastAPI + Gemini service, but returns placeholder questions without calling
any external API. Standard library only.
"""

import json
import random
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8000
DIFFICULTY_TIME = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}


def build_quiz(req: dict) -> dict:
    title = str(req.get("title") or "Sample quiz").strip()
    difficulty = req.get("difficulty") or "Beginner"
    count = max(1, min(int(req.get("num_questions") or 5), 50))
    with_explanations = bool(req.get("include_explanations"))
    rng = random.Random(f"{title}:{difficulty}:{count}")

    questions = []
    for i in range(1, count + 1):
        correct = rng.randrange(4)
        questions.append({
            "text": f"[Mock] {title} - question {i}?",
            "questionType": "SingleChoice",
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
        "description": f"Mock quiz about {title}, generated offline for local development.",
        "difficulty": difficulty,
        "categoryId": req.get("categoryId") or "",
        "timeMinutes": count * DIFFICULTY_TIME.get(difficulty, 1),
        "passingScore": 70,
        "tags": ["mock"],
        "questions": questions,
    }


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
            req = json.loads(self.rfile.read(length) or b"{}")
            self._send(200, build_quiz(req))
        except (ValueError, TypeError) as exc:
            self._send(400, {"detail": str(exc)})


if __name__ == "__main__":
    print(f"Mock AI service listening on :{PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
