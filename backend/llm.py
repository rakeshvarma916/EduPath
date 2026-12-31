"""Gemini JSON generation for EduPath's optional AI features."""
import json
import os
import re
import urllib.error
import urllib.request


class LLMError(Exception):
    pass


def is_enabled():
    return bool(os.environ.get("GEMINI_API_KEY", "").strip())


def _parse_json(text):
    text = re.sub(r"^\x60\x60\x60(?:json)?|\x60\x60\x60$", "", (text or "").strip(), flags=re.M).strip()
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise LLMError("The AI reply was not JSON.")
    try:
        return json.loads(text[start:end + 1])
    except ValueError as error:
        raise LLMError("The AI reply could not be read.") from error


def ask_json(system, user, max_tokens=1500, timeout=45):
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise LLMError("AI features are not configured.")

    model = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    if not re.fullmatch(r"[A-Za-z0-9._-]+", model):
        raise LLMError("The Gemini model name is invalid.")

    body = json.dumps({
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": user}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "maxOutputTokens": max_tokens,
        },
    }).encode("utf-8")

    request = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=body,
        method="POST",
        headers={"content-type": "application/json", "x-goog-api-key": key},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            data = json.load(response)
    except (urllib.error.URLError, OSError, ValueError) as error:
        raise LLMError("The Gemini service could not be reached.") from error

    candidates = data.get("candidates") or [] if isinstance(data, dict) else []
    if not candidates or not isinstance(candidates[0], dict):
        raise LLMError("Gemini did not return a response.")
    content = candidates[0].get("content") or {}
    parts = content.get("parts") or [] if isinstance(content, dict) else []
    text = "".join(
        part.get("text", "") for part in parts
        if isinstance(part, dict) and isinstance(part.get("text"), str)
        and not part.get("thought")
    )
    return _parse_json(text)
