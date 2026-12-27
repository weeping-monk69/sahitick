import argparse
import base64
import json
import os
import py_compile
import re
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
import fitz  # pymupdf
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from taxonomy_registry import (
    format_slug_catalog_for_prompt,
    load_canonical_taxonomy,
    validate_micro_theme_slug,
)

RAW_DIR = ROOT / "raw_pyqs"
OUT_DIR = ROOT / "content_bank"
RAW_DIR.mkdir(exist_ok=True)
OUT_DIR.mkdir(exist_ok=True)
load_dotenv(ROOT / ".env.local")

CANONICAL_MICRO_THEMES, _ = load_canonical_taxonomy()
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
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }
    for attempt in range(1, 5):
        try:
            r = requests.post(url, json=payload, timeout=150)
            if r.status_code == 429:
                wait = 12 * attempt
                print(f"  [WAIT] Rate limited (429). Sleeping {wait}s...")
                time.sleep(wait)
                continue
            if r.status_code != 200:
                print(f"  [WARN] HTTP {r.status_code}: {r.text[:250]}")
                time.sleep(5 * attempt)
                continue
            body = r.json()
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
        except Exception as e:
            print(f"  [WARN] Attempt {attempt} error: {e}")
            time.sleep(5 * attempt)
    raise RuntimeError("Gemini PDF API failed after 4 retries.")


def slice_pdf_bytes(doc, start_page: int, end_page: int) -> bytes:
    sub = fitz.open()
    sub.insert_pdf(doc, from_page=start_page, to_page=end_page)
    data = sub.tobytes()
    sub.close()
    return data


def extract_answer_key(key_path: Path, series: str, model: str) -> dict:
    if not key_path.exists():
        print(f"[INFO] No official answer key found at {key_path.name}; marking answers PROVISIONAL.")
        return {}
    print(f"[KEY] Parsing official answer key: {key_path.name} (Series {series})...")
    prompt = f"""This is an official UPSC CSE Prelims GS Paper-I Answer Key PDF.
Extract the answer for EVERY question (1 to 100) for Booklet Series '{series}' (if only one series is shown, extract that series).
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

    canonical_mt = validate_micro_theme_slug(
        raw.get("micro_theme_slug"),
        context=f"PYQ CSE {year} Q{qnum}",
    )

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


def ingest_year(year: int, series: str, model: str, free: bool, max_pages: int = 0, chunk_size: int = 4):
    paper_path = RAW_DIR / f"{year}_paper.pdf"
    key_path = RAW_DIR / f"{year}_key.pdf"
    out_path = OUT_DIR / f"pyq_{year}_gs1.json"

    if not paper_path.exists():
        print(f"[ERR] Missing file: {paper_path}")
        sys.exit(1)

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    official_keys = extract_answer_key(key_path, series, model)

    by_qnum = {}
    if out_path.exists():
        saved = json.loads(out_path.read_text(encoding="utf-8"))
        for q in saved.get("questions", []):
            if q.get("question_number"):
                by_qnum[int(q["question_number"])] = q
        print(f"[RESUME] Loaded {len(by_qnum)} already extracted questions from {out_path.name}.")

    doc = fitz.open(paper_path)
    total_pages = min(len(doc), max_pages) if max_pages > 0 else len(doc)
    step = max(1, chunk_size - 1)  # 1-page overlap so cross-page questions are never lost

    print(f"\n=== Ingesting UPSC CSE {year} GS-1 ({total_pages} pages, model={model}) ===")
    for start in range(0, total_pages, step):
        end = min(total_pages - 1, start + chunk_size - 1)
        print(f"  [PDF] Pages {start + 1}-{end + 1}/{total_pages}...")
        sub_bytes = slice_pdf_bytes(doc, start, end)
        raw = call_gemini_pdf(sub_bytes, build_chunk_prompt(year, official_keys), model)
        if isinstance(raw, dict) and "questions" in raw:
            raw = raw["questions"]
        if not isinstance(raw, list):
            raw = []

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