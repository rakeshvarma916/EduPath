"""Resume-to-role matching and remote job recommendations."""
import io
import json
import math
import re
import threading
import time
import urllib.error
import urllib.request
import zipfile
from collections import Counter
from html import unescape
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree

from flask import Blueprint, jsonify, request
from werkzeug.exceptions import RequestEntityTooLarge

from ml import _student_id

career_bp = Blueprint("career", __name__)
MAX_FILE = 5 * 1024 * 1024

# Curated role profiles for a local TF-IDF content-based model.
ROLES = [
    ("Frontend Developer", "javascript|typescript|react|html|css|vue|angular|figma|web development", "frontend developer|front end developer|frontend engineer|front end engineer|react developer|ui developer"),
    ("Backend Developer", "python|java|node.js|flask|django|express|sql|postgresql|rest api|c#|spring", "backend developer|back end developer|backend engineer|back end engineer|server engineer"),
    ("Full Stack Developer", "javascript|typescript|react|node.js|python|html|css|sql|rest api|mongodb", "full stack developer|full-stack developer|full stack engineer|full-stack engineer"),
    ("Data Analyst", "sql|excel|python|tableau|power bi|pandas|statistics|data visualization|r", "data analyst|business intelligence analyst|bi analyst|analytics analyst"),
    ("Data Scientist", "python|r|statistics|pandas|numpy|scikit-learn|machine learning|data analysis|matplotlib", "data scientist|applied scientist"),
    ("Machine Learning Engineer", "python|machine learning|pytorch|tensorflow|scikit-learn|numpy|deep learning|model deployment", "machine learning engineer|ml engineer|ai engineer"),
    ("UI/UX Designer", "figma|user research|wireframes|prototyping|usability|interaction design|design systems|accessibility", "ux designer|ui designer|ui/ux designer|product designer|user experience designer"),
    ("Business Analyst", "business analysis|requirements|excel|stakeholder management|process mapping|sql|documentation|agile", "business analyst|business systems analyst"),
    ("Product Manager", "product management|roadmap|stakeholder management|user research|analytics|prioritization|agile|product strategy", "product manager|product owner"),
    ("Technical Writer", "technical writing|documentation|writing|markdown|editing|api documentation|content development", "technical writer|documentation specialist|technical content writer"),
    ("Marketing Analyst", "marketing|analytics|excel|google analytics|campaign analysis|statistics|sql|reporting", "marketing analyst|marketing data analyst|growth analyst"),
    ("Software Test Engineer", "software testing|test cases|automation testing|selenium|pytest|playwright|quality assurance|javascript", "qa engineer|test engineer|software tester|quality assurance engineer"),
]
ROLES = [
    {"title": title, "skills": tuple(skills.split("|")), "titles": tuple(aliases.split("|"))}
    for title, skills, aliases in ROLES
]
SKILLS = set(skill for role in ROLES for skill in role["skills"])
DF = Counter(skill for role in ROLES for skill in set(role["skills"]))
IDF = {skill: math.log((len(ROLES) + 1) / (count + 1)) + 1 for skill, count in DF.items()}
PATTERNS = {
    skill: re.compile(r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])", re.I)
    for skill in SKILLS
}


def extract_text(name, data):
    extension = Path(name).suffix.lower()
    if extension == ".txt":
        return data.decode("utf-8-sig", errors="replace")[:100000]
    if extension == ".pdf":
        try:
            from pypdf import PdfReader
        except ImportError as error:
            raise ValueError("Install the PDF reader from requirements.txt first.") from error
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise ValueError("Please upload an unlocked PDF.")
        return "\n".join((page.extract_text() or "") for page in reader.pages[:30])[:100000]
    if extension == ".docx":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entry = archive.getinfo("word/document.xml")
            if entry.file_size > 2 * 1024 * 1024:
                raise ValueError("This document is too large to read.")
            root = ElementTree.fromstring(archive.read(entry))
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        return "\n".join(
            "".join(node.text or "" for node in paragraph.findall(".//w:t", ns))
            for paragraph in root.findall(".//w:p", ns)
        )[:100000]
    raise ValueError("Choose a PDF, DOCX or TXT file.")


def detected_skills(text):
    return {skill for skill, pattern in PATTERNS.items() if pattern.search(text)}


def rank_roles(text):
    found = detected_skills(text)
    if not found:
        return [], found
    query_norm = math.sqrt(sum(IDF[s] ** 2 for s in found))
    results = []
    for role in ROLES:
        skills = set(role["skills"])
        shared = found & skills
        if not shared:
            continue
        role_norm = math.sqrt(sum(IDF[s] ** 2 for s in skills))
        score = sum(IDF[s] ** 2 for s in shared) / (query_norm * role_norm)
        results.append({
            "title": role["title"],
            "score": round(score * 100),
            "matchedSkills": sorted(shared),
            "skillsToExplore": sorted(skills - found)[:5],
            "_titles": role["titles"],
        })
    results.sort(key=lambda item: (-item["score"], -len(item["matchedSkills"]), item["title"]))
    return results[:3], found


_jobs_lock = threading.Lock()
_jobs_cache = {"time": 0, "jobs": []}
CACHE_SECONDS = 6 * 60 * 60


def get_remote_jobs():
    with _jobs_lock:
        now = time.monotonic()
        if _jobs_cache["time"] and now - _jobs_cache["time"] < CACHE_SECONDS:
            return _jobs_cache["jobs"]
        req = urllib.request.Request(
            "https://remotive.com/api/remote-jobs",
            headers={"User-Agent": "EduPath/1.0", "Accept": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=12) as response:
            data = json.loads(response.read(20 * 1024 * 1024))
        jobs = data.get("jobs", [])
        if not isinstance(jobs, list):
            raise ValueError("Unexpected job feed")
        _jobs_cache.update(time=now, jobs=jobs)
        return jobs


_arbeitnow_cache = {"time": 0, "jobs": []}


def get_arbeitnow_jobs():
    with _jobs_lock:
        now = time.monotonic()
        if _arbeitnow_cache["time"] and now - _arbeitnow_cache["time"] < CACHE_SECONDS:
            return _arbeitnow_cache["jobs"]
        jobs = []
        for page in (1, 2):
            req = urllib.request.Request(
                "https://www.arbeitnow.com/api/job-board-api?page=" + str(page),
                headers={"User-Agent": "EduPath/1.0", "Accept": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=12) as response:
                data = json.loads(response.read(20 * 1024 * 1024))
            items = data.get("data")
            if not isinstance(items, list):
                raise ValueError("Unexpected Arbeitnow feed")
            for item in items:
                if not isinstance(item, dict):
                    continue
                jobs.append({
                    "id": item.get("slug"),
                    "title": item.get("title"),
                    "company_name": item.get("company_name"),
                    "description": item.get("description"),
                    "url": item.get("url"),
                    "candidate_required_location": item.get("location"),
                    "remote": item.get("remote") is True,
                    "source": "Arbeitnow",
                })
            if not (data.get("links") or {}).get("next"):
                break
        _arbeitnow_cache.update(time=now, jobs=jobs)
        return jobs


def rank_jobs(jobs, roles, found):
    results = []
    for job in jobs:
        if not isinstance(job, dict):
            continue
        url = str(job.get("url") or "")
        parsed = urlparse(url)
        if parsed.scheme != "https" or parsed.hostname not in {
            "remotive.com", "www.remotive.com", "arbeitnow.com", "www.arbeitnow.com"
        }:
            continue
        title = str(job.get("title") or "")
        lower = title.lower().replace("–", "-")
        matching = [role for role in roles if any(alias in lower for alias in role["_titles"])]
        if not matching:
            continue
        description = unescape(re.sub(r"<[^>]+>", " ", str(job.get("description") or "")))
        shared = detected_skills(title + " " + description) & found
        role = max(matching, key=lambda item: item["score"])
        score = role["score"] + min(len(shared), 8) * 3
        results.append((score, {
            "id": str(job.get("source") or "Remotive") + ":" + str(job.get("id") or url),
            "source": job.get("source") or "Remotive",
            "workMode": "Remote" if job.get("remote", job.get("source") != "Arbeitnow") else "Location-based",
            "title": title,
            "company": str(job.get("company_name") or ""),
            "location": str(job.get("candidate_required_location") or "See listing"),
            "url": url,
            "matchedRole": role["title"],
            "matchedSkills": sorted(shared)[:5],
        }))
    results.sort(key=lambda pair: -pair[0])
    unique = []
    seen = set()
    for _, item in results:
        key = (item["title"].casefold().strip(), item["company"].casefold().strip())
        if key in seen:
            continue
        seen.add(key)
        unique.append(item)
        if len(unique) == 8:
            break
    return unique


@career_bp.post("/api/career/analyze")
def analyze_resume():
    if not _student_id():
        return jsonify({"error": "Sign in to analyze your resume."}), 401
    request.max_content_length = MAX_FILE + 1024 * 1024
    try:
        upload = request.files.get("resume")
        if not upload or not upload.filename:
            return jsonify({"error": "Choose a resume file first."}), 400
        data = upload.stream.read(MAX_FILE + 1)
    except RequestEntityTooLarge:
        return jsonify({"error": "Resume must be 5 MB or smaller."}), 413
    if len(data) > MAX_FILE:
        return jsonify({"error": "Resume must be 5 MB or smaller."}), 413
    try:
        text = extract_text(upload.filename, data)
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    except Exception:
        return jsonify({"error": "Could not read this file. Try a text-based PDF, DOCX or TXT."}), 400
    if not text.strip():
        return jsonify({"error": "No readable text found. Scanned PDFs need OCR first."}), 400

    roles, found = rank_roles(text)
    jobs = []
    unavailable = []
    if roles:
        feed = []
        for name, loader in (("Remotive", get_remote_jobs), ("Arbeitnow", get_arbeitnow_jobs)):
            try:
                feed.extend(loader())
            except (urllib.error.URLError, OSError, ValueError, TypeError, AttributeError):
                unavailable.append(name)
        jobs = rank_jobs(feed, roles, found)
    for role in roles:
        role.pop("_titles", None)
    return jsonify({"roles": roles, "jobs": jobs, "unavailableSources": unavailable})
