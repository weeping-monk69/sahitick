import argparse
import base64
import difflib
import json
import os
import py_compile
import re
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
try:
    import pymupdf as fitz
except ImportError:
    import fitz
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from taxonomy_registry import (
    format_slug_catalog_for_prompt,
    load_canonical_taxonomy,
    resolve_subject_slug,
    validate_micro_theme_slug,
)

RAW_DIR = ROOT / "raw_pyqs"
OUT_DIR = ROOT / "content_bank"
RAW_DIR.mkdir(exist_ok=True)
OUT_DIR.mkdir(exist_ok=True)
load_dotenv(ROOT / ".env.local")

CANONICAL_MICRO_THEMES, CANONICAL_BY_SUBJECT = load_canonical_taxonomy()
CANONICAL_MICRO_THEMES_LIST = list(CANONICAL_MICRO_THEMES.values())
FULL_TAXONOMY_CATALOG = format_slug_catalog_for_prompt()
print(f"[INFO] Loaded {len(CANONICAL_MICRO_THEMES)} canonical GS-1 micro-themes from data/seeds/gs1-full-taxonomy.json")

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or ""
DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if not API_KEY:
    print("[ERR] .env.local mein GEMINI_API_KEY missing hai.")
    sys.exit(1)


def det_uuid(key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"sahitick.in:{key}"))


def load_valid_signal_codes() -> list:
    sig_file = ROOT / "lib" / "signals.ts"
    if sig_file.exists():
        txt = sig_file.read_text(encoding="utf-8")
        m = re.search(r"export\s+type\s+SignalCode\s*=([\s\S]*?);", txt)
        if m:
            codes = re.findall(r"['\"]([A-Z0-9_]+)['\"]", m.group(1))
            if codes:
                return list(dict.fromkeys(codes))
    return ["EXTREME_SCOPE_TRAP", "FACT_DATA_SWAP_TRAP", "OPTION_PAIR_STRUCTURE"]


VALID_SIGNALS = load_valid_signal_codes()


def strip_duplicate_statements(q_text: str, stmts: list, is_hi: bool = False) -> str:
    text = str(q_text or "").strip()
    if not text or not stmts:
        return text

    danda = "\u0964"
    kathan = "\u0915\u0925\u0928"

    for s in stmts:
        st = str(s.get("text", "")).strip()
        if not st:
            continue
        st_pat = r"\s+".join(re.escape(tok) for tok in st.split())
        end_punct = "[" + re.escape("." + danda) + "]?" if not st.endswith((".", danda)) else ""
        prefix_pat = (
            r"(?:\s*(?:"
            r"Statement[\s\-]*(?:I{1,3}|[0-9]+)\s*[:\.\-]?"
            + r"|" + kathan + r"[\s\-]*(?:I{1,3}|[0-9]+)\s*[:\.\-]?"
            + r"|\(?[0-9]+\)?[\.\):]"
            + r")\s*)?"
        )
        text = re.sub(prefix_pat + st_pat + end_punct, " ", text, flags=re.IGNORECASE)

    if len(stmts) >= 2 and re.search(r"(?:^|\s)1[\.\)]\s+", text) and re.search(r"\s2[\.\)]\s+", text):
        m_start = re.search(r"(?:^|\s)1[\.\)]\s+", text)
        prefix = text[: m_start.start()].strip()
        m_q = re.search("([^." + danda + r"?]+\?)\s*$", text)
        suffix = m_q.group(1).strip() if m_q else ""
        text = f"{prefix} {suffix}".strip()

    text = re.sub(r"\s+", " ", text).strip()
    sep = (danda + " ") if is_hi else ". "
    text = re.sub(
        r":\s+(?=(?:Which|How many|Select|Identify|In the|With reference|[^\x00-\x7F]))",
        sep,
        text,
        flags=re.IGNORECASE,
    )
    if not text:
        return "\u0928\u093f\u092e\u094d\u0928\u0932\u093f\u0916\u093f\u0924 \u0915\u0925\u0928\u094b\u0902 \u092a\u0930 \u0935\u093f\u091a\u093e\u0930 \u0915\u0940\u091c\u093f\u090f:" if is_hi else "Consider the following statements:"
    return text


_FALLBACK_STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "consider", "correct",
    "following", "for", "from", "given", "how", "in", "into", "is", "it",
    "not", "of", "on", "one", "only", "or", "reference", "select", "statement",
    "statements", "that", "the", "these", "this", "to", "two", "using",
    "was", "were", "what", "which", "who", "with", "above", "below", "code",
}

_SUBJECT_KEYWORD_HINTS = (
    ("indian-polity", ("polity", "constitution", "parliament", "judiciary", "governance", "panchayat", "federal")),
    ("indian-economy", ("econom", "fiscal", "monetary", "banking", "budget", "inflation", "gdp", "rbi", "tax")),
    ("environment-ecology", ("environ", "ecolog", "biodivers", "climate", "wildlife", "forest", "pollution", "species", "wetland")),
    ("geography", ("geograph", "geomorph", "climatolog", "ocean", "monsoon", "river", "soil", "mapping", "plate")),
    ("history-art-culture", ("histor", "art", "culture", "mughal", "vedic", "buddh", "jain", "ancient", "medieval", "modern", "bhakti", "freedom")),
    ("science-technology", ("science", "tech", "biotech", "space", "isro", "defence", "cyber", "quantum", "disease", "vaccine")),
    ("international-relations-ca", ("international", "current", "global", "treaty", "summit", "bilateral", "diplomac", "geopolit")),
)

SAFETY_SETTINGS_BLOCK_NONE = [
    {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
    {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
    {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
    {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
]

NON_RETRYABLE_FINISH_REASONS = {
    "SAFETY",
    "RECITATION",
    "PROHIBITED_CONTENT",
    "BLOCKLIST",
    "SPII",
    "MAX_TOKENS",
}


class GeminiNonRetryableError(RuntimeError):
    """Raised when retrying the exact same PDF chunk will not succeed (e.g. SAFETY/RECITATION/MAX_TOKENS)."""


def _tokenize_for_slug(text) -> set:
    return {
        w
        for w in re.findall(r"[a-z0-9]+", str(text or "").lower())
        if len(w) >= 2 and w not in _FALLBACK_STOPWORDS
    }


def _infer_subject_slug(subject, raw_slug) -> str:
    direct = resolve_subject_slug(subject)
    if direct:
        return direct
    for probe in (str(subject or "").lower(), str(raw_slug or "").lower()):
        if not probe:
            continue
        for subj_slug, hints in _SUBJECT_KEYWORD_HINTS:
            if any(h in probe for h in hints):
                return subj_slug
    return ""


def resolve_fallback_canonical_slug(raw_slug, subject, topic, question_text) -> dict:
    """Deterministically map any non-canonical micro_theme_slug to one of the 242 canonical slugs."""
    raw_slug_clean = re.sub(r"[^a-z0-9]+", "-", str(raw_slug or "").strip().lower()).strip("-")
    if raw_slug_clean and raw_slug_clean in CANONICAL_MICRO_THEMES:
        return CANONICAL_MICRO_THEMES[raw_slug_clean]

    target_subject_slug = _infer_subject_slug(subject, raw_slug_clean)
    same_subject_records = CANONICAL_BY_SUBJECT.get(target_subject_slug, []) if target_subject_slug else []

    slug_tokens = _tokenize_for_slug(raw_slug_clean)
    topic_tokens = _tokenize_for_slug(topic)
    q_tokens = _tokenize_for_slug(question_text)

    close_same = (
        difflib.get_close_matches(raw_slug_clean, [r["slug"] for r in same_subject_records], n=5, cutoff=0.45)
        if (raw_slug_clean and same_subject_records)
        else []
    )
    close_all = (
        difflib.get_close_matches(raw_slug_clean, list(CANONICAL_MICRO_THEMES.keys()), n=5, cutoff=0.55)
        if raw_slug_clean
        else []
    )
    title_to_slug = {
        re.sub(r"[^a-z0-9]+", "-", r["name"].lower()).strip("-"): r["slug"]
        for r in CANONICAL_MICRO_THEMES_LIST
    }
    close_titles = (
        [title_to_slug[t] for t in difflib.get_close_matches(raw_slug_clean, list(title_to_slug.keys()), n=5, cutoff=0.55)]
        if raw_slug_clean
        else []
    )

    best_rec = None
    best_total = -1.0
    best_content = -1.0

    for rec in CANONICAL_MICRO_THEMES_LIST:
        rec_slug = rec["slug"]
        rec_slug_tokens = _tokenize_for_slug(rec_slug)
        rec_title_tokens = _tokenize_for_slug(f"{rec['name']} {rec['theme_name']}")
        rec_all_tokens = rec_slug_tokens | rec_title_tokens

        content_score = 0.0
        if slug_tokens:
            content_score += 4.0 * len(slug_tokens & rec_all_tokens)
            content_score += 2.5 * (len(slug_tokens & rec_slug_tokens) / len(slug_tokens))
        if topic_tokens:
            content_score += 2.5 * len(topic_tokens & rec_all_tokens)
        if q_tokens:
            content_score += 1.0 * min(len(q_tokens & rec_all_tokens), 6)

        if raw_slug_clean:
            slug_sim = difflib.SequenceMatcher(None, raw_slug_clean, rec_slug).ratio()
            name_norm = re.sub(r"[^a-z0-9]+", "-", rec["name"].lower()).strip("-")
            title_sim = difflib.SequenceMatcher(None, raw_slug_clean, name_norm).ratio()
            content_score += 4.0 * max(slug_sim, title_sim)

        if rec_slug in close_same:
            content_score += 3.5 - 0.4 * close_same.index(rec_slug)
        if rec_slug in close_all:
            content_score += 2.5 - 0.3 * close_all.index(rec_slug)
        if rec_slug in close_titles:
            content_score += 2.0 - 0.25 * close_titles.index(rec_slug)

        subject_bonus = 3.5 if (target_subject_slug and rec["subject_slug"] == target_subject_slug) else 0.0
        total_score = content_score + subject_bonus

        if total_score > best_total or (total_score == best_total and content_score > best_content):
            best_total = total_score
            best_content = content_score
            best_rec = rec

    if best_rec is not None and best_content >= 1.5:
        return best_rec

    if same_subject_records:
        for rec in same_subject_records:
            if rec.get("priority_tier") == "high":
                return rec
        return same_subject_records[0]

    return CANONICAL_MICRO_THEMES_LIST[0]


def call_gemini_pdf(pdf_bytes: bytes, prompt: str, model: str):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
    b64 = base64.b64encode(pdf_bytes).decode("ascii")
    payload = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": "application/pdf", "data": b64}},
                    {"text": prompt},
                ]
            }
        ],
        "safetySettings": SAFETY_SETTINGS_BLOCK_NONE,
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }
    last_err = None
    for attempt in range(1, 5):
        try:
            r = requests.post(url, json=payload, timeout=150)
            if r.status_code == 429:
                wait = 12 * attempt
                print(f"  [WAIT] Rate limited (429). Sleeping {wait}s...")
                time.sleep(wait)
                continue
            if r.status_code != 200:
                last_err = f"HTTP {r.status_code}: {r.text[:250]}"
                print(f"  [WARN] {last_err}")
                time.sleep(5 * attempt)
                continue
            data = r.json()
            prompt_feedback = data.get("promptFeedback")
            candidates = data.get("candidates") or []
            if not candidates:
                msg = f"Gemini returned no candidates (finishReason=NONE, promptFeedback={prompt_feedback})"
                if isinstance(prompt_feedback, dict) and prompt_feedback.get("blockReason"):
                    raise GeminiNonRetryableError(msg)
                raise RuntimeError(msg)

            cand = candidates[0] if isinstance(candidates[0], dict) else {}
            finish_reason = cand.get("finishReason", "UNKNOWN")
            parts = (cand.get("content") or {}).get("parts") or []
            text_chunks = [
                p.get("text", "")
                for p in parts
                if isinstance(p, dict) and isinstance(p.get("text"), str) and p.get("text").strip()
            ]
            if not text_chunks:
                msg = f"Gemini returned empty parts/text (finishReason={finish_reason}, promptFeedback={prompt_feedback})"
                if finish_reason in NON_RETRYABLE_FINISH_REASONS:
                    raise GeminiNonRetryableError(msg)
                raise RuntimeError(msg)

            text = "\n".join(text_chunks).strip()
            if text.startswith("```"):
                text = re.sub(r"^```(?:json)?\s*", "", text)
                text = re.sub(r"\s*```$", "", text)
            try:
                return json.loads(text)
            except json.JSONDecodeError as je:
                if finish_reason == "MAX_TOKENS":
                    raise GeminiNonRetryableError(
                        f"Gemini truncated JSON output (finishReason=MAX_TOKENS, promptFeedback={prompt_feedback}): {je}"
                    )
                raise RuntimeError(f"Invalid JSON from Gemini (finishReason={finish_reason}): {je}")
        except GeminiNonRetryableError as e:
            print(f"  [WARN] Non-retryable Gemini response: {e}")
            raise
        except Exception as e:
            last_err = e
            print(f"  [WARN] Attempt {attempt} error: {e}")
            if attempt < 4:
                time.sleep(5 * attempt)
    raise RuntimeError(f"Gemini PDF API failed after 4 retries: {last_err}")


def slice_pdf_bytes(doc, start_page: int, end_page: int) -> bytes:
    sub = fitz.open()
    sub.insert_pdf(doc, from_page=start_page, to_page=end_page)
    data = sub.tobytes()
    sub.close()
    return data


def extract_answer_key(key_path: Path, year: int, series: str, model: str) -> dict:
    series_code = str(series or "A").strip().upper()
    cache_path = RAW_DIR / f".cache_{year}_{series_code}_keys.json"
    if cache_path.exists():
        try:
            cached = json.loads(cache_path.read_text(encoding="utf-8"))
            if isinstance(cached, dict) and cached:
                cleaned = {int(k): str(v) for k, v in cached.items()}
                print(f"[KEY-CACHE] Loaded {len(cleaned)} cached keys from {cache_path.name}.")
                return cleaned
        except Exception as e:
            print(f"[WARN] Could not read key cache {cache_path.name} ({e}); re-parsing key PDF.")

    if not key_path.exists():
        print(f"[INFO] No official answer key found at {key_path.name}; marking answers PROVISIONAL.")
        return {}
    print(f"[KEY] Parsing official answer key: {key_path.name} (Series {series_code})...")
    prompt = f"""This is an official UPSC CSE Prelims GS Paper-I Answer Key PDF.
Extract the answer for EVERY question (1 to 100) for Booklet Series '{series_code}' (if only one series is shown, extract that series).
If a question is officially dropped (marked X, *, Dropped, etc.), set its value to "DROPPED".
Return STRICT JSON object mapping question number strings to "A", "B", "C", "D", or "DROPPED":
{{"1": "A", "2": "C", "3": "DROPPED"}}"""
    res = call_gemini_pdf(key_path.read_bytes(), prompt, model)
    cleaned = {}
    if isinstance(res, dict):
        for k, v in res.items():
            m = re.search(r"\d+", str(k))
            if not m:
                continue
            qnum = int(m.group(0))
            val = str(v).strip().upper()
            if val in ("A", "B", "C", "D"):
                cleaned[qnum] = val
            elif "DROP" in val or val in ("X", "*"):
                cleaned[qnum] = "DROPPED"
    print(f"[KEY] Extracted {len(cleaned)} official keys.")
    if cleaned:
        try:
            cache_path.write_text(
                json.dumps({str(k): v for k, v in sorted(cleaned.items())}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except Exception as e:
            print(f"[WARN] Failed to write key cache {cache_path.name}: {e}")
    return cleaned


def build_chunk_prompt(year: int, key_subset: dict) -> str:
    key_hint = ""
    if key_subset:
        key_hint = (
            f"\nOFFICIAL UPSC ANSWER KEY (MUST FOLLOW STRICTLY where question_number matches): "
            f"{json.dumps(key_subset)}\n"
        )
    return f"""You are a verbatim UPSC CSE Prelims GS Paper-I digitizer and diagnostic analyst for SahiTick.

TASK: Extract ALL complete multiple-choice questions visible in ENGLISH on these pages of the official UPSC CSE Prelims {year} GS-1 PDF.
- If these pages contain ONLY cover/instructions OR ONLY Hindi translations with no English question text, return an empty JSON array `[]`.
- Extract ONLY questions that have all 4 options (a)/(b)/(c)/(d) visible on these pages (skip half-cut questions; overlapping chunks will capture them).
{key_hint}
STRICT RULES:
1. VERBATIM ACCURACY: Copy the exact official UPSC wording for `question_text`, `statements`, and `options`. Do NOT paraphrase or alter facts.
2. CRITICAL (NO DUPLICATION): For multi-statement questions (1., 2., 3. or Statement-I / Statement-II), NEVER repeat the numbered statements inside `question_text` or `question_text_hi`. Put ONLY the intro + closing question in `question_text` (e.g., "Consider the following statements. Which of the statements given above is/are correct?") and put the statements ONLY inside `statements` / `statements_hi`. For direct single-stem questions, keep `statements` as `[]`.
3. BILINGUAL HINDI: If official Hindi text is visible on the same page, use it verbatim; otherwise translate faithfully into crisp official UPSC Hindi.
4. METADATA:
   - `micro_theme_slug`: REQUIRED. Choose EXACTLY ONE canonical slug verbatim from the 242-slug GS-1 catalog below. NEVER invent, abbreviate, or modify a slug.
   - `subject`: One of "Polity", "Economy", "Environment", "History", "Geography", "Science & Tech", "Current Affairs & IR".
   - `selection_tier`: "MUST_DO" (peer_accuracy 65-86), "FIFTY_FIFTY" (38-58), or "BOUNCER" (15-34).
   - `signal_tags`: 1 to 2 codes STRICTLY from {json.dumps(VALID_SIGNALS)}.
   - `explanation` & `explanation_hi`: Sharp 3-4 line UPSC post-mortem explaining each statement and the elimination logic.

CANONICAL GS-1 MICRO-THEME SLUGS (pick EXACTLY ONE slug for `micro_theme_slug`):
{FULL_TAXONOMY_CATALOG}

RETURN STRICT JSON ARRAY:
[
  {{
    "question_number": 1,
    "micro_theme_slug": "parliament-sessions-motions-bills",
    "subject": "Polity",
    "module_name": "Parliament & Executive",
    "topic": "Specific topic",
    "concept_cluster": "Core UPSC concept",
    "peripheral_angles": ["Related angle 1", "Related angle 2"],
    "question_text": "Clean lead-in + closing question (NO numbered statements repeated here)",
    "question_text_hi": "Hindi lead-in + closing question",
    "statements": [{{"id": "1", "text": "Exact statement 1", "is_correct": true}}],
    "statements_hi": [{{"id": "1", "text": "Hindi statement 1", "is_correct": true}}],
    "options": [
      {{"key": "A", "text": "..."}},
      {{"key": "B", "text": "..."}},
      {{"key": "C", "text": "..."}},
      {{"key": "D", "text": "..."}}
    ],
    "options_hi": [
      {{"key": "A", "text": "..."}},
      {{"key": "B", "text": "..."}},
      {{"key": "C", "text": "..."}},
      {{"key": "D", "text": "..."}}
    ],
    "correct_option": "B",
    "explanation": "Concise UPSC explanation...",
    "explanation_hi": "Concise Hindi explanation...",
    "selection_tier": "FIFTY_FIFTY",
    "trap_keywords": ["only", "all"],
    "trap_keywords_hi": ["\u0915\u0947\u0935\u0932"],
    "peer_accuracy": 48.0,
    "signal_tags": ["{VALID_SIGNALS[0]}"]
  }}
]"""


def normalize_options(opts):
    by_key = {}
    if isinstance(opts, list):
        for item in opts:
            if isinstance(item, dict):
                k = str(item.get("key", "")).strip().upper()[:1]
                t = str(item.get("text", "")).strip()
                if k in ("A", "B", "C", "D") and t:
                    by_key[k] = t
    if len(by_key) < 4:
        return None
    return [{"key": k, "text": by_key[k]} for k in ("A", "B", "C", "D")]


def normalize_statements(stmts):
    if not isinstance(stmts, list):
        return []
    out = []
    for idx, s in enumerate(stmts, 1):
        if isinstance(s, dict) and str(s.get("text", "")).strip():
            out.append({
                "id": str(s.get("id", idx)),
                "text": str(s["text"]).strip(),
                "is_correct": bool(s.get("is_correct", False)),
            })
    return out


def normalize_pyq(raw: dict, year: int, official_keys: dict, now_iso: str):
    try:
        qnum = int(raw.get("question_number", 0))
    except Exception:
        return None
    if qnum < 1 or qnum > 100:
        return None

    opts = normalize_options(raw.get("options"))
    if not opts:
        return None
    opts_hi = normalize_options(raw.get("options_hi")) or opts

    stmts = normalize_statements(raw.get("statements", []))
    stmts_hi = normalize_statements(raw.get("statements_hi", []))
    if len(stmts_hi) != len(stmts):
        stmts_hi = stmts

    q_text = strip_duplicate_statements(str(raw.get("question_text", "")).strip(), stmts, is_hi=False)
    q_text_hi = strip_duplicate_statements(str(raw.get("question_text_hi") or q_text).strip(), stmts_hi, is_hi=True)
    if not q_text:
        return None

    exp = str(raw.get("explanation", "")).strip()
    exp_hi = str(raw.get("explanation_hi") or exp).strip()

    if qnum in official_keys:
        if official_keys[qnum] == "DROPPED":
            key_status = "DROPPED"
            correct = "A"
            exp = "[UPSC Official Key: Question Dropped] " + exp
            exp_hi = "[UPSC \u0906\u0927\u093f\u0915\u093e\u0930\u093f\u0915 \u0909\u0924\u094d\u0924\u0930 \u0915\u0941\u0902\u091c\u0940: \u092a\u094d\u0930\u0936\u094d\u0928 \u0939\u091f\u093e\u092f\u093e \u0917\u092f\u093e] " + exp_hi
        else:
            key_status = "OFFICIAL"
            correct = official_keys[qnum]
    else:
        key_status = "PROVISIONAL"
        correct = str(raw.get("correct_option", "A")).strip().upper()[:1]
        if correct not in ("A", "B", "C", "D"):
            correct = "A"

    tier = str(raw.get("selection_tier", "FIFTY_FIFTY")).strip().upper()
    if tier not in ("MUST_DO", "FIFTY_FIFTY", "BOUNCER"):
        tier = "FIFTY_FIFTY"

    try:
        acc = float(raw.get("peer_accuracy", 50.0))
    except Exception:
        acc = 50.0
    acc = round(max(12.0, min(92.0, acc)), 1)

    raw_sigs = raw.get("signal_tags") or []
    sigs = [str(s).strip() for s in raw_sigs if str(s).strip() in VALID_SIGNALS][:2]
    if not sigs:
        sigs = [VALID_SIGNALS[0]]

    raw_slug = raw.get("micro_theme_slug")
    try:
        canonical_mt = validate_micro_theme_slug(
            raw_slug,
            context=f"PYQ CSE {year} Q{qnum}",
        )
    except ValueError:
        canonical_mt = resolve_fallback_canonical_slug(
            raw_slug=raw_slug,
            subject=raw.get("subject"),
            topic=raw.get("topic") or raw.get("module_name"),
            question_text=q_text,
        )
        print(f"  [SLUG-FALLBACK] Q{qnum}: '{raw_slug}' -> '{canonical_mt['slug']}'")

    subject = str(raw.get("subject") or canonical_mt["subject_display"]).strip()[:60]
    module_name = str(raw.get("module_name") or canonical_mt["theme_name"]).strip()[:100]
    periph = [str(x).strip() for x in (raw.get("peripheral_angles") or []) if str(x).strip()][:4] or [module_name]
    traps = [str(x).strip() for x in (raw.get("trap_keywords") or []) if str(x).strip()][:4]
    traps_hi = [str(x).strip() for x in (raw.get("trap_keywords_hi") or []) if str(x).strip()][:4]

    return {
        "id": det_uuid(f"pyq:cse:{year}:q{qnum:03d}"),
        "paper_type": "GS_1",
        "source_type": "PYQ_15YR",
        "exam_source": "CSE",
        "parent_pyq_id": None,
        "year": year,
        "subject": subject,
        "subject_slug": canonical_mt["subject_slug"],
        "theme_slug": canonical_mt["theme_slug"],
        "micro_theme_slug": canonical_mt["slug"],
        "module_name": module_name,
        "topic": str(raw.get("topic") or module_name).strip()[:120],
        "concept_cluster": str(raw.get("concept_cluster") or module_name).strip()[:140],
        "peripheral_angles": periph,
        "csat_category": None,
        "question_text": q_text,
        "question_text_hi": q_text_hi,
        "statements": stmts,
        "statements_hi": stmts_hi,
        "options": opts,
        "options_hi": opts_hi,
        "correct_option": correct,
        "explanation": exp,
        "explanation_hi": exp_hi,
        "selection_tier": tier,
        "trap_keywords": traps,
        "trap_keywords_hi": traps_hi,
        "peer_accuracy": acc,
        "created_at": now_iso,
        "question_number": qnum,
        "official_key_status": key_status,
        "signal_tags": sigs,
    }


def _compute_contiguous_end(by_qnum: dict) -> int:
    end = 0
    while (end + 1) in by_qnum:
        end += 1
    return end


def _analyze_pdf_pages(doc, total_pages: int):
    """Extract embedded text per page and flag obvious cover/rough-work/Hindi-only pages."""
    page_texts = [doc[i].get_text("text") or "" for i in range(total_pages)]
    english_pages = sum(1 for t in page_texts if len(re.findall(r"[A-Za-z]{3,}", t)) >= 20)
    has_text_layer = english_pages >= max(3, total_pages // 5)

    skip_pages = set()
    if has_text_layer:
        for i in range(total_pages):
            text = page_texts[i]
            upper = text.upper()
            eng_words = re.findall(r"[A-Za-z]{3,}", text)
            dev_chars = re.findall(r"[\u0900-\u097F]", text)
            has_options = bool(re.search(r"\(\s*[aA]\s*\)", text))
            has_q_cue = bool(re.search(r"(?i)which of the following|consider the following", text))

            if "SPACE FOR ROUGH WORK" in upper and len(eng_words) < 35:
                skip_pages.add(i)
            elif ("DO NOT OPEN THIS TEST BOOKLET" in upper or "INSTRUCTIONS" in upper) and not has_options and not has_q_cue:
                skip_pages.add(i)
            elif len(eng_words) < 12 and (len(dev_chars) >= 60 or (len(text.strip()) < 20 and len(doc[i].get_images()) == 0)):
                skip_pages.add(i)

    return page_texts, has_text_layer, skip_pages


def _find_resume_start_page(
    by_qnum: dict,
    page_texts: list,
    has_text_layer: bool,
    skip_pages: set,
    total_pages: int,
    progress_path: Path,
    max_pages: int,
) -> int:
    if max_pages > 0 or not by_qnum:
        return 0

    contiguous_end = _compute_contiguous_end(by_qnum)
    if contiguous_end == 0:
        return 0

    if progress_path.exists():
        try:
            prog = json.loads(progress_path.read_text(encoding="utf-8"))
            cached_end = int(prog.get("contiguous_end", 0))
            cached_next = int(prog.get("next_start", 0))
            if cached_end == contiguous_end and 0 < cached_next < total_pages:
                print(
                    f"[RESUME] Using progress cache ({progress_path.name}): "
                    f"Q1..Q{contiguous_end} complete; starting from page {cached_next + 1}/{total_pages}."
                )
                return cached_next
        except Exception:
            pass

    if has_text_layer:
        anchor_q = by_qnum[contiguous_end]
        parts = [str(anchor_q.get("question_text", ""))]
        parts.extend(str(s.get("text", "")) for s in (anchor_q.get("statements") or []))
        parts.extend(str(o.get("text", "")) for o in (anchor_q.get("options") or []))
        q_tokens = {
            w
            for w in re.findall(r"[a-z]{4,}", " ".join(parts).lower())
            if w not in _FALLBACK_STOPWORDS
        }
        if len(q_tokens) >= 4:
            best_page = -1
            best_ratio = 0.0
            for idx, txt in enumerate(page_texts):
                if idx in skip_pages:
                    continue
                p_tokens = set(re.findall(r"[a-z]{4,}", txt.lower()))
                if not p_tokens:
                    continue
                ratio = len(q_tokens & p_tokens) / len(q_tokens)
                if ratio > best_ratio:
                    best_ratio = ratio
                    best_page = idx
            if best_page >= 0 and best_ratio >= 0.55:
                resume_start = max(0, best_page - 1)
                print(
                    f"[RESUME] Anchored Q{contiguous_end} at page {best_page + 1}/{total_pages} "
                    f"(match={best_ratio:.0%}); resuming from page {resume_start + 1} (1-page overlap)."
                )
                return resume_start

    conservative_start = max(0, (contiguous_end // 6) - 1)
    if conservative_start >= total_pages:
        return 0
    if conservative_start > 0:
        print(
            f"[RESUME] Contiguous Q1..Q{contiguous_end} already saved; "
            f"resuming conservatively from page {conservative_start + 1}/{total_pages}."
        )
    return conservative_start


def _extract_raw_qnums(items: list) -> list:
    qns = []
    for it in items:
        if isinstance(it, dict):
            try:
                qn = int(it.get("question_number", 0))
                if 1 <= qn <= 100:
                    qns.append(qn)
            except Exception:
                pass
    return qns


def extract_chunk_with_fallback(
    doc,
    start: int,
    end: int,
    total_pages: int,
    prompt: str,
    model: str,
    failed_single_pages: set,
    succeeded_single_pages: set,
):
    """Extract questions for pages [start..end] (0-based inclusive).

    On failure, automatically splits 4-page chunks -> 2-page sub-chunks -> 1-page retries,
    logging [SKIP] only if even a single page fails.
    """
    span = end - start + 1
    if span == 1 and (start in failed_single_pages or start in succeeded_single_pages):
        return [], (start in failed_single_pages)

    label = f"Page {start + 1}/{total_pages}" if span == 1 else f"Pages {start + 1}-{end + 1}/{total_pages}"
    print(f"  [PDF] {label}...")
    try:
        sub_bytes = slice_pdf_bytes(doc, start, end)
        raw = call_gemini_pdf(sub_bytes, prompt, model)
        if isinstance(raw, dict) and "questions" in raw:
            raw = raw["questions"]
        if not isinstance(raw, list):
            raw = []
        if span == 1:
            succeeded_single_pages.add(start)
        return raw, False
    except Exception as e:
        if span == 1:
            failed_single_pages.add(start)
            print(f"  [SKIP] Page {start + 1}/{total_pages} failed even on single-page retry: {e}")
            return [], True

        if span == 2:
            print(f"  [RETRY-SPLIT] Pages {start + 1}-{end + 1} failed ({e}). Retrying 1 page at a time...")
            combined = []
            had_skip = False
            for p in (start, end):
                sub_items, sub_skip = extract_chunk_with_fallback(
                    doc, p, p, total_pages, prompt, model, failed_single_pages, succeeded_single_pages
                )
                combined.extend(sub_items)
                had_skip = had_skip or sub_skip
                time.sleep(0.8)
            return combined, had_skip

        print(f"  [RETRY-SPLIT] Pages {start + 1}-{end + 1} failed ({e}). Splitting into 2-page sub-chunks...")
        combined = []
        had_skip = False
        if span == 3:
            for s, e_sub in ((start, start + 1), (start + 1, end)):
                if s in failed_single_pages and e_sub in failed_single_pages:
                    had_skip = True
                    continue
                sub_items, sub_skip = extract_chunk_with_fallback(
                    doc, s, e_sub, total_pages, prompt, model, failed_single_pages, succeeded_single_pages
                )
                combined.extend(sub_items)
                had_skip = had_skip or sub_skip
                time.sleep(1.0)
            return combined, had_skip

        mid = start + (span // 2) - 1
        left_items, left_skip = extract_chunk_with_fallback(
            doc, start, mid, total_pages, prompt, model, failed_single_pages, succeeded_single_pages
        )
        combined.extend(left_items)
        had_skip = had_skip or left_skip
        time.sleep(1.0)

        right_items, right_skip = extract_chunk_with_fallback(
            doc, mid + 1, end, total_pages, prompt, model, failed_single_pages, succeeded_single_pages
        )
        combined.extend(right_items)
        had_skip = had_skip or right_skip

        left_qns = _extract_raw_qnums(left_items)
        right_qns = _extract_raw_qnums(right_items)
        boundary_contiguous = bool(left_qns and right_qns and min(right_qns) <= max(left_qns) + 1)
        if not boundary_contiguous and mid not in failed_single_pages and (mid + 1) not in failed_single_pages:
            time.sleep(1.0)
            bridge_items, bridge_skip = extract_chunk_with_fallback(
                doc, mid, mid + 1, total_pages, prompt, model, failed_single_pages, succeeded_single_pages
            )
            combined.extend(bridge_items)
            had_skip = had_skip or bridge_skip

        return combined, had_skip


def ingest_year(year: int, series: str, model: str, free: bool, max_pages: int = 0, chunk_size: int = 4):
    paper_path = RAW_DIR / f"{year}_paper.pdf"
    key_path = RAW_DIR / f"{year}_key.pdf"
    out_path = OUT_DIR / f"pyq_{year}_gs1.json"
    progress_path = RAW_DIR / f".cache_{year}_progress.json"

    if not paper_path.exists():
        print(f"[ERR] Missing file: {paper_path}")
        sys.exit(1)

    by_qnum = {}
    if out_path.exists():
        saved = json.loads(out_path.read_text(encoding="utf-8"))
        for q in saved.get("questions", []):
            if q.get("question_number"):
                by_qnum[int(q["question_number"])] = q
        print(f"[RESUME] Loaded {len(by_qnum)} already extracted questions from {out_path.name}.")

    if len(by_qnum) >= 100 and max_pages == 0:
        print(f"[SKIP] {year} already has 100/100 Qs")
        return

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    official_keys = extract_answer_key(key_path, year, series, model)

    doc = fitz.open(paper_path)
    total_pages = min(len(doc), max_pages) if max_pages > 0 else len(doc)
    step = max(1, chunk_size - 1)  # 1-page overlap so cross-page questions are never lost

    page_texts, has_text_layer, skip_pages = _analyze_pdf_pages(doc, total_pages)
    resume_start = _find_resume_start_page(
        by_qnum, page_texts, has_text_layer, skip_pages, total_pages, progress_path, max_pages
    )
    chunk_prompt = build_chunk_prompt(year, official_keys)
    failed_single_pages = set()
    succeeded_single_pages = set()

    print(f"\n=== Ingesting UPSC CSE {year} GS-1 ({total_pages} pages, model={model}) ===")
    for start in range(resume_start, total_pages, step):
        end = min(total_pages - 1, start + chunk_size - 1)
        if has_text_layer and all(p in skip_pages for p in range(start, end + 1)):
            print(f"  [SKIP-CHUNK] Pages {start + 1}-{end + 1}/{total_pages} (cover/rough-work/non-English)")
            continue

        try:
            raw, had_skip = extract_chunk_with_fallback(
                doc, start, end, total_pages, chunk_prompt, model, failed_single_pages, succeeded_single_pages
            )
        except Exception as e:
            print(f"  [SKIP] Unexpected chunk error on pages {start + 1}-{end + 1}: {e}")
            raw, had_skip = [], True

        added = 0
        for item in raw:
            norm = normalize_pyq(item, year, official_keys, now_iso)
            if not norm:
                continue
            qn = norm["question_number"]
            if qn not in by_qnum:
                by_qnum[qn] = norm
                added += 1

        ordered = [by_qnum[k] for k in sorted(by_qnum.keys())]
        quiz_row = {
            "id": det_uuid(f"quiz:pyq:cse:{year}:gs1"),
            "title": f"UPSC CSE Prelims {year} — Official GS-1 PYQ",
            "title_hi": f"UPSC CSE Prelims {year} \u2014 \u0906\u0927\u093f\u0915\u093e\u0930\u093f\u0915 GS-1 PYQ",
            "description": f"Verbatim official UPSC CSE Prelims {year} GS Paper-I with locked answer key, bilingual statements, and 8-Signal elimination audit.",
            "description_hi": f"UPSC CSE Prelims {year} \u0915\u093e \u0905\u0938\u0932\u0940 GS-1 \u092a\u0947\u092a\u0930 \u2014 \u0906\u0927\u093f\u0915\u093e\u0930\u093f\u0915 \u0909\u0924\u094d\u0924\u0930 \u0915\u0941\u0902\u091c\u0940, \u0939\u093f\u0902\u0926\u0940-\u0907\u0902\u0917\u094d\u0932\u093f\u0936 \u0914\u0930 8-Signal \u0911\u0921\u093f\u091f \u0915\u0947 \u0938\u093e\u0925\u0964",
            "quiz_tier": "PYQ_ARCHIVE",
            "paper_type": "GS_1",
            "subject_filter": None,
            "module_filter": None,
            "duration_seconds": 7200 if len(ordered) >= 50 else max(900, len(ordered) * 72),
            "is_free_trial": free,
            "question_ids": [q["id"] for q in ordered],
            "created_at": now_iso,
            "release_date": now_iso,
        }
        out_path.write_text(
            json.dumps({"quizzes": [quiz_row], "questions": ordered}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        if max_pages == 0 and not had_skip:
            try:
                progress_path.write_text(
                    json.dumps(
                        {
                            "contiguous_end": _compute_contiguous_end(by_qnum),
                            "next_start": min(total_pages, start + step),
                            "total_pages": total_pages,
                        },
                        indent=2,
                    ),
                    encoding="utf-8",
                )
            except Exception:
                pass
        print(f"  [SAVED] +{added} new (total {len(ordered)}/100 Qs in {out_path.name})")
        if len(ordered) >= 100:
            print("  [COMPLETE] All 100 questions captured!")
            break
        time.sleep(1.5)

    doc.close()
    missing = [n for n in range(1, 101) if n not in by_qnum]
    if missing and max_pages == 0:
        print(f"[NOTE] Missing question numbers ({len(missing)}): {missing[:20]}")
    print(f"[DONE] {out_path} ready for upload_to_supabase.py")


def main():
    parser = argparse.ArgumentParser(description="SahiTick Official UPSC PYQ PDF Ingestor")
    parser.add_argument("--year", type=int, help="Exam year (e.g. 2024)")
    parser.add_argument("--all", action="store_true", help="Ingest all *_paper.pdf files in raw_pyqs/")
    parser.add_argument("--series", type=str, default="A", help="Booklet series (A/B/C/D)")
    parser.add_argument("--free", action="store_true", help="Mark quiz as free trial (default: Pro)")
    parser.add_argument("--smoke", action="store_true", help="Test only first 6 pages")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help="Gemini model name")
    args = parser.parse_args()

    if args.year:
        ingest_year(args.year, args.series, args.model, args.free, max_pages=6 if args.smoke else 0)
    elif args.all:
        papers = sorted(RAW_DIR.glob("*_paper.pdf"), reverse=True)
        if not papers:
            print("[WARN] raw_pyqs/ mein koi *_paper.pdf file nahi mili (e.g. 2024_paper.pdf).")
            return
        for idx, p in enumerate(papers):
            m = re.match(r"(\d{4})_paper\.pdf", p.name)
            if not m:
                continue
            yr = int(m.group(1))
            # Make the latest year free so visitors can experience real PYQ audit immediately
            ingest_year(yr, args.series, args.model, free=(idx == 0), max_pages=6 if args.smoke else 0)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()