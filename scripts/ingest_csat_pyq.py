import argparse
import base64
import json
import os
import re
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
import requests
from dotenv import load_dotenv

try:
    import pymupdf
except ImportError:
    import fitz as pymupdf

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw_pyqs"
OUT_DIR = ROOT / "content_bank"
OUT_DIR.mkdir(exist_ok=True)
load_dotenv(ROOT / ".env.local")

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or ""
DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if not API_KEY:
    print("[ERR] .env.local mein GEMINI_API_KEY missing hai.")
    sys.exit(1)


def det_uuid(key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"sahitick.in:{key}"))


def load_reference_enums() -> dict:
    ref = {"source_type": "OFFICIAL_PYQ", "exam_source": "UPSC_CSE", "quiz_tier": "PYQ_ARCHIVE"}
    for p in sorted(OUT_DIR.glob("pyq_*_gs1.json"), reverse=True):
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
            if d.get("quizzes"):
                ref["quiz_tier"] = d["quizzes"][0].get("quiz_tier") or ref["quiz_tier"]
            if d.get("questions"):
                q0 = d["questions"][0]
                ref["source_type"] = q0.get("source_type") or ref["source_type"]
                ref["exam_source"] = q0.get("exam_source") or ref["exam_source"]
            break
        except Exception:
            pass
    return ref


def load_rc_signals() -> list:
    sig_file = ROOT / "lib" / "signals.ts"
    allowed = ("EXTREME_SCOPE_TRAP", "CONTRAST_FLAWED_REASON", "BALANCED_POSSIBILITY_CLUE")
    if sig_file.exists():
        txt = sig_file.read_text(encoding="utf-8")
        m = re.search(r"export\s+type\s+SignalCode\s*=([\s\S]*?);", txt)
        if m:
            codes = set(re.findall(r"['\"]([A-Z0-9_]+)['\"]", m.group(1)))
            return [s for s in allowed if s in codes]
    return list(allowed)


REF_ENUMS = load_reference_enums()
RC_ALLOWED_SIGNALS = load_rc_signals()


def render_page_b64(doc, page_idx: int, dpi: int = 140) -> str:
    pix = doc[page_idx].get_pixmap(dpi=dpi)
    return base64.b64encode(pix.tobytes("png")).decode("ascii")


def safe_json_loads(text: str):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        fixed = re.sub(r'(?<!\\)\\(?![\\"bfnrtu/])', r'\\\\', text)
        return json.loads(fixed)


def call_gemini_vision(prompt: str, b64_images: list, model: str, temp: float = 0.15):
    """Returns (parsed_json_or_None, reason_str). Stops immediately on RECITATION to save tokens."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
    parts = [{"text": prompt}]
    for img in b64_images:
        parts.append({"inlineData": {"mimeType": "image/png", "data": img}})

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": temp,
            "responseMimeType": "application/json",
        },
    }
    for attempt in range(1, 4):
        try:
            r = requests.post(url, json=payload, timeout=180)
            if r.status_code == 429:
                wait = 12 * attempt
                print(f"  [WAIT] Rate limited (429). Sleeping {wait}s...")
                time.sleep(wait)
                continue
            if r.status_code != 200:
                print(f"  [WARN] HTTP {r.status_code}: {r.text[:220]}")
                time.sleep(4 * attempt)
                continue
            body = r.json()
            cand = (body.get("candidates") or [{}])[0]
            reason = str(cand.get("finishReason") or "OK")
            parts_out = (cand.get("content") or {}).get("parts") or []
            if reason in ("RECITATION", "PROHIBITED_CONTENT", "SAFETY") or not parts_out:
                return None, reason
            text = parts_out[0].get("text", "")
            return safe_json_loads(text), "OK"
        except Exception as e:
            print(f"  [WARN] Attempt {attempt} error: {e}")
            time.sleep(3 * attempt)
    return None, "ERROR"


def detect_booklet_series(paper_doc, model: str) -> str:
    p1_img = render_page_b64(paper_doc, 0, dpi=130)
    prompt = (
        "Look at this exam cover page. Find the Booklet Series letter (top-right box: A, B, C, or D). "
        'Return STRICT JSON: {"series": "A"}'
    )
    res, _ = call_gemini_vision(prompt, [p1_img], model, temp=0.0)
    if isinstance(res, dict):
        s = str(res.get("series", "A")).strip().upper()[:1]
        if s in ("A", "B", "C", "D"):
            return s
    return "A"


def extract_official_key(key_path: Path, series: str, model: str) -> dict:
    if not key_path.exists():
        print(f"  [WARN] Key PDF nahi mila: {key_path.name}")
        return {}
    doc = pymupdf.open(key_path)
    if len(doc) == 4 and series in ("A", "B", "C", "D"):
        imgs = [render_page_b64(doc, ("A", "B", "C", "D").index(series), dpi=180)]
    else:
        imgs = [render_page_b64(doc, i, dpi=150) for i in range(len(doc))]
    doc.close()

    prompt = f"""Read this official CSAT (Paper-II) Answer Key image.
Extract ALL 80 answers (1 to 80) strictly for SERIES "{series}" ONLY.
If a question is dropped/marked "X", return "X".
Return STRICT JSON: {{"1": "A", "2": "B", ..., "80": "D"}}"""

    res, _ = call_gemini_vision(prompt, imgs, model, temp=0.0)
    ans_map = {}
    if isinstance(res, dict):
        if "answers" in res and isinstance(res["answers"], dict):
            res = res["answers"]
        for k, v in res.items():
            m = re.search(r"\d+", str(k))
            val = str(v or "").strip().upper()[:1]
            if m and val in ("A", "B", "C", "D", "X"):
                qnum = int(m.group(0))
                if 1 <= qnum <= 80:
                    ans_map[qnum] = val
    print(f"  [KEY] Extracted {len(ans_map)}/80 official answers for Series {series}")
    return ans_map


def build_extract_prompt(year: int, page_nums: list, anti_recitation: bool = False) -> str:
    passage_rule = (
        "To keep output compact and avoid verbatim repetition, put each Reading Comprehension passage ONCE inside `passages` (keyed as 'P1', 'P2'...) and `passages_hi`, and set `passage_id: 'P1'` on every question that uses it (do NOT repeat the passage inside `question_text`)."
    )
    if anti_recitation:
        passage_rule += (
            " Format each passage in clean, clear paragraph prose preserving 100% of every fact, logic, and argument needed to answer the questions without unnecessary typographical mirroring."
        )

    return f"""Convert the English aptitude/comprehension questions visible on these pages ({page_nums}) into structured bilingual JSON for a study database.

RULES:
1. Extract ONLY complete English-language questions (Q1 to Q80) visible on these pages. Ignore Hindi-only booklet pages, cover pages, and rough work (return `{{"passages": {{}}, "passages_hi": {{}}, "questions": []}}` if none).
2. {passage_rule}
3. DATA SUFFICIENCY / STATEMENTS: Put numbered Statement-1 / Statement-2 ONLY in `statements` and `statements_hi`, NOT inside `question_text`. Otherwise keep `statements: []`.
4. Set `csat_category` to `"READING_COMP"`, `"QUANT"`, or `"REASONING"`.
5. PURE CSAT POLICY:
   - For QUANT & REASONING: set `signal_tags` to `[]` and write clear step-by-step math/logic explanations (avoid LaTeX backslashes; use plain readable math like `x^2`, `1/3`, `*`).
   - For READING_COMP: pick 0–1 code from {json.dumps(RC_ALLOWED_SIGNALS)} only if an extreme/scope trap applies, else `[]`.
6. Skip any question cut off at the page edge missing its A/B/C/D options.
7. Solve carefully to provide `correct_option` (A/B/C/D).

RETURN STRICT JSON OBJECT:
{{
  "passages": {{"P1": "Passage text in English..."}},
  "passages_hi": {{"P1": "Natural Hindi translation of passage..."}},
  "questions": [
    {{
      "question_number": 1,
      "passage_id": "P1",
      "csat_category": "READING_COMP",
      "module_name": "Reading Comprehension — Inference",
      "topic": "Specific CSAT topic",
      "concept_cluster": "Core skill tested",
      "peripheral_angles": ["Key method 1", "Watch-out 2"],
      "question_text": "Question prompt (without repeating passage if passage_id is set)...",
      "question_text_hi": "Hindi question prompt...",
      "statements": [],
      "statements_hi": [],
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
      "explanation": "Step-by-step verified solution...",
      "explanation_hi": "Step-by-step Hindi solution...",
      "selection_tier": "FIFTY_FIFTY",
      "trap_keywords": [],
      "trap_keywords_hi": [],
      "peer_accuracy": 55.0,
      "signal_tags": []
    }}
  ]
}}"""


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


def normalize_question(raw: dict, passages: dict, passages_hi: dict, year: int, official_key: dict, now_iso: str):
    try:
        qnum = int(raw.get("question_number"))
    except Exception:
        return None
    if not (1 <= qnum <= 80):
        return None

    opts = normalize_options(raw.get("options"))
    if not opts:
        return None
    opts_hi = normalize_options(raw.get("options_hi")) or opts

    cat = str(raw.get("csat_category", "QUANT")).strip().upper()
    if cat not in ("READING_COMP", "QUANT", "REASONING"):
        cat = "QUANT"

    tier = str(raw.get("selection_tier", "FIFTY_FIFTY")).strip().upper()
    if tier not in ("MUST_DO", "FIFTY_FIFTY", "BOUNCER"):
        tier = "FIFTY_FIFTY"

    model_ans = str(raw.get("correct_option", "A")).strip().upper()[:1]
    if model_ans not in ("A", "B", "C", "D"):
        model_ans = "A"

    key_ans = official_key.get(qnum)
    if key_ans in ("A", "B", "C", "D"):
        final_ans = key_ans
        key_status = "OFFICIAL"
    else:
        final_ans = model_ans
        key_status = "PROVISIONAL"

    sigs = [str(s).strip() for s in (raw.get("signal_tags") or []) if str(s).strip() in RC_ALLOWED_SIGNALS][:1] if cat == "READING_COMP" else []

    stmts = normalize_statements(raw.get("statements"))
    stmts_hi = normalize_statements(raw.get("statements_hi"))
    if len(stmts_hi) != len(stmts):
        stmts_hi = stmts

    q_text = str(raw.get("question_text") or "").strip()
    q_text_hi = str(raw.get("question_text_hi") or q_text).strip()

    pid = str(raw.get("passage_id") or "").strip()
    if pid and pid in passages:
        p_en = str(passages.get(pid) or "").strip()
        p_hi = str(passages_hi.get(pid) or p_en).strip()
        if p_en and p_en[:40].lower() not in q_text.lower():
            q_text = f"Passage:\n{p_en}\n\n{q_text}"
        if p_hi and p_hi[:30].lower() not in q_text_hi.lower():
            q_text_hi = f"\u092a\u0930\u093f\u091a\u094d\u091b\u0947\u0926:\n{p_hi}\n\n{q_text_hi}"

    if len(q_text) < 15:
        return None

    try:
        acc = round(max(12.0, min(92.0, float(raw.get("peer_accuracy", 52.0)))), 1)
    except Exception:
        acc = 52.0

    mod = str(raw.get("module_name") or cat.replace("_", " ").title()).strip()[:120]
    return {
        "id": det_uuid(f"pyq:csat:{year}:q{qnum:03d}"),
        "paper_type": "CSAT",
        "source_type": REF_ENUMS["source_type"],
        "exam_source": REF_ENUMS["exam_source"],
        "parent_pyq_id": None,
        "year": year,
        "subject": "CSAT",
        "module_name": mod,
        "topic": str(raw.get("topic") or mod).strip()[:120],
        "concept_cluster": str(raw.get("concept_cluster") or mod).strip()[:140],
        "peripheral_angles": [str(x).strip() for x in (raw.get("peripheral_angles") or []) if str(x).strip()][:4] or [mod],
        "csat_category": cat,
        "question_text": q_text,
        "question_text_hi": q_text_hi,
        "statements": stmts,
        "statements_hi": stmts_hi,
        "options": opts,
        "options_hi": opts_hi,
        "correct_option": final_ans,
        "explanation": str(raw.get("explanation") or "").strip(),
        "explanation_hi": str(raw.get("explanation_hi") or raw.get("explanation") or "").strip(),
        "selection_tier": tier,
        "trap_keywords": [str(x).strip() for x in (raw.get("trap_keywords") or []) if str(x).strip()][:3],
        "trap_keywords_hi": [str(x).strip() for x in (raw.get("trap_keywords_hi") or []) if str(x).strip()][:3],
        "peer_accuracy": acc,
        "created_at": now_iso,
        "question_number": qnum,
        "official_key_status": key_status,
        "signal_tags": sigs,
    }


def parse_batch_payload(res):
    if isinstance(res, list):
        return {}, {}, res
    if isinstance(res, dict):
        return (
            res.get("passages") if isinstance(res.get("passages"), dict) else {},
            res.get("passages_hi") if isinstance(res.get("passages_hi"), dict) else {},
            res.get("questions") if isinstance(res.get("questions"), list) else [],
        )
    return {}, {}, []


def save_output(out_path: Path, year: int, is_free: bool, by_qnum: dict, now_iso: str):
    ordered = [by_qnum[k] for k in sorted(by_qnum.keys())]
    quiz_row = {
        "id": det_uuid(f"quiz:pyq:csat:{year}"),
        "title": f"UPSC CSE Prelims {year} — Official CSAT Paper-II (PYQ)",
        "title_hi": f"UPSC CSE \u092a\u094d\u0930\u0940\u0932\u093f\u092e\u094d\u0938 {year} \u2014 \u0906\u0927\u093f\u0915\u093e\u0930\u093f\u0915 CSAT \u092a\u0947\u092a\u0930-II (PYQ)",
        "description": f"Official UPSC {year} CSAT (GS Paper-II) paper locked to the official UPSC answer key with bilingual step-by-step solutions.",
        "description_hi": f"\u0906\u0927\u093f\u0915\u093e\u0930\u093f\u0915 UPSC {year} CSAT (\u092a\u0947\u092a\u0930-II) \u092a\u094d\u0930\u0936\u094d\u0928-\u092a\u0924\u094d\u0930 \u2014 \u0911\u092b\u093f\u0936\u093f\u092f\u0932 \u0906\u0902\u0938\u0930 \u0915\u0940 \u0914\u0930 \u0938\u094d\u091f\u0947\u092a-\u092c\u093e\u092f-\u0938\u094d\u091f\u0947\u092a \u0939\u093f\u0902\u0926\u0940/\u0907\u0902\u0917\u094d\u0932\u093f\u0936 \u0938\u092e\u093e\u0927\u093e\u0928 \u0915\u0947 \u0938\u093e\u0925\u0964",
        "quiz_tier": REF_ENUMS["quiz_tier"],
        "paper_type": "CSAT",
        "subject_filter": "CSAT",
        "module_filter": None,
        "duration_seconds": 7200,
        "is_free_trial": is_free,
        "question_ids": [q["id"] for q in ordered],
        "created_at": now_iso,
        "release_date": now_iso,
    }
    out_path.write_text(json.dumps({"quizzes": [quiz_row], "questions": ordered}, ensure_ascii=False, indent=2), encoding="utf-8")


def merge_results(res, by_qnum, year, official_key, now_iso):
    passages, passages_hi, items = parse_batch_payload(res)
    added = 0
    for raw in items:
        if not isinstance(raw, dict):
            continue
        q = normalize_question(raw, passages, passages_hi, year, official_key, now_iso)
        if not q:
            continue
        qn = q["question_number"]
        if qn not in by_qnum or len(q["question_text"]) > len(by_qnum[qn]["question_text"]):
            if qn not in by_qnum:
                added += 1
            by_qnum[qn] = q
    return added


def ingest_year(year: int, series_arg: str, is_free: bool, model: str):
    paper_path = RAW_DIR / f"{year}_csat_paper.pdf"
    key_path = RAW_DIR / f"{year}_csat_key.pdf"
    out_path = OUT_DIR / f"pyq_{year}_csat.json"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if not paper_path.exists():
        print(f"[ERR] Missing paper PDF: {paper_path}")
        return

    by_qnum = {}
    if out_path.exists():
        existing = json.loads(out_path.read_text(encoding="utf-8")).get("questions", [])
        for q in existing:
            if q.get("question_number"):
                by_qnum[int(q["question_number"])] = q
        if len(by_qnum) >= 78:
            print(f"[SKIP] {out_path.name} already has {len(by_qnum)}/80 Qs.")
            return

    doc = pymupdf.open(paper_path)
    total_pages = len(doc)
    series = detect_booklet_series(doc, model) if series_arg == "AUTO" else series_arg.upper()
    print(f"\n=== Ingesting UPSC {year} CSAT PYQ ({total_pages} pages | Series {series} | Free={is_free}) ===")

    official_key = extract_official_key(key_path, series, model)

    # 3-page windows with 1-page overlap (step=2) + instant 1-page fallback on RECITATION
    for start in range(1, total_pages, 2):
        if len(by_qnum) >= 80:
            print("  [COMPLETE] All 80/80 CSAT questions captured — stopping early!")
            break

        end = min(total_pages, start + 3)
        page_indices = list(range(start, end))
        page_nums = [i + 1 for i in page_indices]

        print(f"  [SCAN] Pages {page_nums[0]}-{page_nums[-1]}/{total_pages} (captured: {len(by_qnum)}/80)...")
        imgs = [render_page_b64(doc, i, dpi=140) for i in page_indices]
        res, reason = call_gemini_vision(build_extract_prompt(year, page_nums, anti_recitation=False), imgs, model, temp=0.15)

        added = 0
        if reason == "OK" and res is not None:
            added += merge_results(res, by_qnum, year, official_key, now_iso)
        elif reason == "RECITATION":
            print(f"    [SPLIT] RECITATION on pages {page_nums[0]}-{page_nums[-1]} -> falling back to 1-page mode...")
            for pi in page_indices:
                pnum = pi + 1
                img_one = [render_page_b64(doc, pi, dpi=145)]
                r1, reason1 = call_gemini_vision(build_extract_prompt(year, [pnum], anti_recitation=False), img_one, model, temp=0.25)
                if reason1 == "RECITATION":
                    r1, reason1 = call_gemini_vision(build_extract_prompt(year, [pnum], anti_recitation=True), img_one, model, temp=0.35)
                if reason1 == "OK" and r1 is not None:
                    a1 = merge_results(r1, by_qnum, year, official_key, now_iso)
                    added += a1
                    if a1:
                        print(f"      -> Page {pnum}: +{a1} Qs (total: {len(by_qnum)}/80)")
                time.sleep(0.8)

        if by_qnum:
            save_output(out_path, year, is_free, by_qnum, now_iso)
        print(f"    -> +{added} new Qs (total: {len(by_qnum)}/80)")
        time.sleep(0.8)

    doc.close()
    if by_qnum:
        save_output(out_path, year, is_free, by_qnum, now_iso)
    print(f"[DONE] Saved {out_path.name} ({len(by_qnum)}/80 Qs | Series {series})")


def main():
    parser = argparse.ArgumentParser(description="SahiTick CSAT PYQ Ingestor (Recitation-Resilient + Deduplicated Passages)")
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--series", type=str, default="AUTO")
    parser.add_argument("--free", action="store_true")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL)
    args = parser.parse_args()
    ingest_year(args.year, args.series, args.free, args.model)


if __name__ == "__main__":
    main()