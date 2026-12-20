import argparse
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

ROOT = Path(__file__).resolve().parent.parent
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


def load_valid_signal_codes() -> list:
    sig_file = ROOT / "lib" / "signals.ts"
    if sig_file.exists():
        txt = sig_file.read_text(encoding="utf-8")
        m = re.search(r"export\s+type\s+SignalCode\s*=([\s\S]*?);", txt)
        if m:
            codes = re.findall(r"['\"]([A-Z0-9_]+)['\"]", m.group(1))
            if codes:
                return list(dict.fromkeys(codes))
    return []


ALL_SIGNALS = load_valid_signal_codes()
# Only these signals make genuine sense on UPSC Reading Comprehension; Quant & Reasoning stay pure (no GS signals)
RC_ALLOWED_SIGNALS = [
    s for s in ("EXTREME_SCOPE_TRAP", "CONTRAST_FLAWED_REASON", "BALANCED_POSSIBILITY_CLUE")
    if s in ALL_SIGNALS
]
print(f"[INFO] CSAT Signal Policy -> QUANT/REASONING: [] (pure math/logic) | RC: {RC_ALLOWED_SIGNALS}")

# Authentic UPSC CSAT (GS Paper-II) 80-Q Blueprint: 30 RC + 30 Quant + 20 Reasoning
CSAT_FULL_BLUEPRINT = [
    ("READING_COMP", "Reading Comprehension — Assumptions & Main Idea", 10),
    ("READING_COMP", "Reading Comprehension — Inference & Corollary", 10),
    ("READING_COMP", "Reading Comprehension — Critical & Logical Message", 10),
    ("QUANT", "Number System, Divisibility & Remainder Theorems", 10),
    ("QUANT", "Percentages, Ratios, Averages & Time-Speed-Work", 10),
    ("QUANT", "Permutations, Combinations, Probability & Data Sufficiency", 10),
    ("REASONING", "Syllogism, Statements-Conclusions & Seating/Ranking", 10),
    ("REASONING", "Coding-Decoding, Series, Clocks, Calendars & Blood Relations", 10),
]

CSAT_PACK = [
    {
        "slug": "csat_mock_01_free_diagnostic",
        "title": "SahiTick CSAT Signature Full Mock #01 — Baseline Qualifier (GS-2)",
        "title_hi": "SahiTick CSAT \u0938\u093f\u0917\u094d\u0928\u0947\u091a\u0930 \u092b\u0941\u0932 \u092e\u0949\u0915 #01 \u2014 \u092c\u0947\u0938\u0932\u093e\u0907\u0928 \u0915\u094d\u0935\u093e\u0932\u093f\u092b\u093e\u092f\u0930 (GS-2)",
        "description": "Free 80-question UPSC CSAT Paper-II full mock balancing Reading Comprehension, Quant/Number System, and Logical Reasoning.",
        "description_hi": "\u092b\u094d\u0930\u0940 80 \u0938\u0935\u093e\u0932\u094b\u0902 \u0915\u093e UPSC CSAT \u092a\u0947\u092a\u0930-II \u092b\u0941\u0932 \u092e\u0949\u0915 \u2014 \u092c\u094b\u0927\u0917\u092e\u094d\u092f\u0924\u093e (RC), \u0917\u0923\u093f\u0924 \u0914\u0930 \u0924\u0930\u094d\u0915\u0936\u0915\u094d\u0924\u093f \u0915\u0947 \u0938\u093e\u0925\u0964",
        "quiz_tier": "FULL_MOCK",
        "is_free_trial": True,
        "duration_seconds": 7200,
        "theme": "UPSC 2023-2026 CSAT Paper-II level — sharp RC inference, pure Number System/Quant logic, and Reasoning discipline",
        "blueprint": CSAT_FULL_BLUEPRINT,
    },
    {
        "slug": "csat_mock_02_pro_qualifier",
        "title": "SahiTick CSAT Signature Full Mock #02 — High-Difficulty Stress Test (GS-2)",
        "title_hi": "SahiTick CSAT \u0938\u093f\u0917\u094d\u0928\u0947\u091a\u0930 \u092b\u0941\u0932 \u092e\u0949\u0915 #02 \u2014 \u0939\u093e\u0908-\u0921\u093f\u092b\u093f\u0915\u0932\u094d\u091f\u0940 \u0938\u094d\u091f\u094d\u0930\u0947\u0938 \u091f\u0947\u0938\u094d\u091f (GS-2)",
        "description": "Calibrated to tough UPSC CSAT standards with Data Sufficiency, Permutations, multi-step Reasoning, and nuanced RC.",
        "description_hi": "\u0915\u0920\u093f\u0928 UPSC CSAT \u0938\u094d\u0924\u0930 \u0915\u093e \u092b\u0941\u0932 \u092e\u0949\u0915 \u2014 Data Sufficiency, Permutations, Reasoning \u0914\u0930 \u091f\u094d\u0930\u093f\u0915\u0940 RC \u0915\u0947 \u0938\u093e\u0925\u0964",
        "quiz_tier": "FULL_MOCK",
        "is_free_trial": False,
        "duration_seconds": 7200,
        "theme": "UPSC 2023/2024 tough CSAT style — Data Sufficiency, Number Theory, multi-condition Reasoning, and tight RC passages",
        "blueprint": CSAT_FULL_BLUEPRINT,
    },
    {
        "slug": "csat_drill_01_free_sprint",
        "title": "CSAT Qualifier Sprint #01 — RC & Number System",
        "title_hi": "CSAT \u0915\u094d\u0935\u093e\u0932\u093f\u092b\u093e\u092f\u0930 \u0938\u094d\u092a\u094d\u0930\u093f\u0902\u091f #01 \u2014 RC \u0914\u0930 \u0928\u0902\u092c\u0930 \u0938\u093f\u0938\u094d\u091f\u092e",
        "description": "Free 20-question rapid CSAT qualifier drill focused on high-yield RC inference and Number System calculations.",
        "description_hi": "\u092b\u094d\u0930\u0940 20 \u0938\u0935\u093e\u0932\u094b\u0902 \u0915\u093e CSAT \u0921\u094d\u0930\u093f\u0932 \u2014 \u0938\u092c\u0938\u0947 \u091c\u093c\u094d\u092f\u093e\u0926\u093e \u092a\u0942\u091b\u0947 \u091c\u093e\u0928\u0947 \u0935\u093e\u0932\u0947 RC \u0914\u0930 Number System \u0938\u0935\u093e\u0932\u0964",
        "quiz_tier": "MINI_DRILL",
        "is_free_trial": True,
        "duration_seconds": 1800,
        "theme": "High-yield UPSC CSAT qualifying questions to safely cross 66.67 marks",
        "blueprint": [
            ("READING_COMP", "Reading Comprehension — Assumptions & Inference", 10),
            ("QUANT", "Number System, Ratios & Basic Numeracy", 10),
        ],
    },
]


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
    text = re.sub(r"\s+", " ", text).strip()
    return text or str(q_text or "").strip()


def call_gemini(prompt: str, model: str) -> list:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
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
            parsed = json.loads(text)
            if isinstance(parsed, dict) and "questions" in parsed:
                parsed = parsed["questions"]
            if isinstance(parsed, list) and len(parsed) > 0:
                return parsed
        except Exception as e:
            print(f"  [WARN] Attempt {attempt} error: {e}")
            time.sleep(5 * attempt)
    raise RuntimeError("Gemini API failed after 4 retries.")


def build_csat_prompt(category: str, module_name: str, count: int, theme: str, mock_label: str) -> str:
    if category == "READING_COMP":
        cat_rules = (
            "Each question MUST include a crisp, self-contained UPSC-style passage (90-140 words) directly inside "
            "`question_text` (and translated into natural UPSC Hindi in `question_text_hi`), followed by the exact "
            "UPSC question (e.g., 'Which one of the following statements best reflects the most logical and rational inference...'). "
            "Keep `statements` as `[]` unless asking about 2 numbered assumptions (put numbered assumptions ONLY in `statements`, never repeated in `question_text`)."
        )
        sig_rule = f"Pick 0 to 1 code strictly from {json.dumps(RC_ALLOWED_SIGNALS)} if an extreme/out-of-scope option trap applies; otherwise `[]`."
        trap_rule = "1-2 extreme/scope trap words from options if any, else `[]`."
        exp_rule = "Concise 3-4 line RC explanation showing the passage anchor and why each wrong option is extreme/out-of-scope."
    elif category == "QUANT":
        cat_rules = (
            "Create PURE UPSC CSAT Quantitative Aptitude / Basic Numeracy / Data Sufficiency problems — NO GS-style elimination tricks. "
            "DOUBLE-CHECK every arithmetic step before writing options so the numerical answer is 100% indisputable and matches `correct_option`. "
            "For Data Sufficiency questions with Statement-1 and Statement-2, put the statements ONLY in `statements` / `statements_hi` (never duplicated in `question_text`). For direct numerical problems, keep `statements` as `[]`."
        )
        sig_rule = "ALWAYS set `signal_tags` to `[]` (pure math problem, no GS elimination signals)."
        trap_rule = "1-2 key mathematical constraints in the problem (e.g. 'distinct integers', 'at least', 'non-zero'), or `[]`."
        exp_rule = "Clear step-by-step mathematical calculation with formula/shortcut and exact final numerical verification."
    else:
        cat_rules = (
            "Create PURE UPSC CSAT Logical Reasoning problems (Syllogism, Coding-Decoding, Direction, Blood Relations, Ranking, Series, Clocks/Calendars) — NO GS-style elimination tricks. "
            "Verify every deductive step so EXACTLY ONE option is logically indisputable. "
            "Keep `statements` as `[]` unless there are explicit numbered Statements/Conclusions (never duplicate them in `question_text`)."
        )
        sig_rule = "ALWAYS set `signal_tags` to `[]` (pure reasoning problem, no GS elimination signals)."
        trap_rule = "1-2 logical constraint phrases (e.g. 'only a few', 'immediate left', 'cannot be determined'), or `[]`."
        exp_rule = "Clear step-by-step logical deduction / sequence / Venn diagram breakdown proving the single correct option."

    return f"""You are a senior UPSC CSE Prelims CSAT (GS Paper-II) setter and mathematician creating 100% verified MCQs for SahiTick.

TASK: Generate EXACTLY {count} original UPSC CSAT (GS Paper-II) questions for:
- Test: {mock_label}
- CSAT Category: {category}
- Module: {module_name}
- Style: {theme}

CATEGORY-SPECIFIC RULES:
{cat_rules}

STRICT ACCURACY & FORMAT RULES:
1. ZERO math or logic errors. Solve every problem completely before setting `correct_option`.
2. Mix across {count} questions: ~40% MUST_DO (peer_accuracy 65-85), ~40% FIFTY_FIFTY (38-58), ~20% BOUNCER (15-34).
3. BILINGUAL: Provide clean natural official UPSC Hindi in `question_text_hi`, `statements_hi`, `options_hi`, `explanation_hi`, `trap_keywords_hi`.
4. `signal_tags`: {sig_rule}
5. `trap_keywords`: {trap_rule}
6. `explanation` & `explanation_hi`: {exp_rule}

RETURN STRICT JSON ARRAY of EXACTLY {count} objects:
[
  {{
    "topic": "Specific CSAT topic",
    "concept_cluster": "Core CSAT skill",
    "peripheral_angles": ["Formula/Method 1", "Watch-out 2"],
    "question_text": "English question (including passage for RC)...",
    "question_text_hi": "Hindi question (including passage for RC)...",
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
    "peer_accuracy": 52.0,
    "signal_tags": []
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
    return [{"key": k, "text": by_key.get(k, f"Option {k}")} for k in ("A", "B", "C", "D")]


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


def normalize_question(raw: dict, spec: dict, category: str, module_name: str, q_num: int, now_iso: str) -> dict:
    tier = str(raw.get("selection_tier", "FIFTY_FIFTY")).strip().upper()
    if tier not in ("MUST_DO", "FIFTY_FIFTY", "BOUNCER"):
        tier = "FIFTY_FIFTY"

    correct = str(raw.get("correct_option", "A")).strip().upper()[:1]
    if correct not in ("A", "B", "C", "D"):
        correct = "A"

    try:
        acc = float(raw.get("peer_accuracy", 50.0))
    except Exception:
        acc = 50.0
    acc = round(max(12.0, min(92.0, acc)), 1)

    # Pure Quant & Reasoning NEVER get GS elimination signals
    if category == "READING_COMP":
        raw_sigs = raw.get("signal_tags") or []
        sigs = [str(s).strip() for s in raw_sigs if str(s).strip() in RC_ALLOWED_SIGNALS][:1]
    else:
        sigs = []

    stmts = normalize_statements(raw.get("statements", []))
    stmts_hi = normalize_statements(raw.get("statements_hi", []))
    if len(stmts_hi) != len(stmts):
        stmts_hi = stmts

    q_text = strip_duplicate_statements(str(raw.get("question_text", "")).strip(), stmts, is_hi=False)
    q_text_hi = strip_duplicate_statements(str(raw.get("question_text_hi") or q_text).strip(), stmts_hi, is_hi=True)

    periph = [str(x).strip() for x in (raw.get("peripheral_angles") or []) if str(x).strip()][:4] or [module_name]
    traps = [str(x).strip() for x in (raw.get("trap_keywords") or []) if str(x).strip()][:3]
    traps_hi = [str(x).strip() for x in (raw.get("trap_keywords_hi") or []) if str(x).strip()][:3]

    return {
        "id": det_uuid(f"csat:{spec['slug']}:q{q_num:03d}"),
        "paper_type": "CSAT",
        "source_type": "STATIC_AROUND_PYQ",
        "exam_source": "GENERATED",
        "parent_pyq_id": None,
        "year": 2026,
        "subject": "CSAT",
        "module_name": module_name,
        "topic": str(raw.get("topic") or module_name).strip()[:120],
        "concept_cluster": str(raw.get("concept_cluster") or module_name).strip()[:140],
        "peripheral_angles": periph,
        "csat_category": category,
        "question_text": q_text,
        "question_text_hi": q_text_hi,
        "statements": stmts,
        "statements_hi": stmts_hi,
        "options": normalize_options(raw.get("options")),
        "options_hi": normalize_options(raw.get("options_hi") or raw.get("options")),
        "correct_option": correct,
        "explanation": str(raw.get("explanation", "")).strip(),
        "explanation_hi": str(raw.get("explanation_hi") or raw.get("explanation", "")).strip(),
        "selection_tier": tier,
        "trap_keywords": traps,
        "trap_keywords_hi": traps_hi,
        "peer_accuracy": acc,
        "created_at": now_iso,
        "question_number": None,
        "official_key_status": "PROVISIONAL",
        "signal_tags": sigs,
    }


def generate_csat_quiz(spec: dict, model: str, max_batches: int = 0):
    out_path = OUT_DIR / f"{spec['slug']}.json"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    blueprint = spec["blueprint"][:max_batches] if max_batches > 0 else spec["blueprint"]

    existing_qs = []
    if out_path.exists():
        existing_qs = json.loads(out_path.read_text(encoding="utf-8")).get("questions", [])

    target_total = sum(b[2] for b in blueprint)
    if len(existing_qs) >= target_total:
        print(f"[SKIP] {spec['slug']} already complete ({len(existing_qs)}/{target_total} Qs).")
        return out_path

    questions = list(existing_qs)
    q_cursor = 0
    print(f"\n=== Generating CSAT {spec['slug']} (target: {target_total} Qs) ===")
    for idx, (category, module_name, count) in enumerate(blueprint, 1):
        batch_end = q_cursor + count
        if len(questions) >= batch_end:
            print(f"  [RESUME] Batch {idx}/{len(blueprint)} ({category}) already done.")
            q_cursor = batch_end
            continue

        print(f"  [GEN] Batch {idx}/{len(blueprint)}: {category} - {module_name} ({count} Qs)...")
        raw_list = call_gemini(build_csat_prompt(category, module_name, count, spec["theme"], spec["title"]), model)
        for i, raw in enumerate(raw_list[:count]):
            questions.append(normalize_question(raw, spec, category, module_name, q_cursor + i + 1, now_iso))

        q_cursor = len(questions)
        quiz_row = {
            "id": det_uuid(f"quiz:csat:{spec['slug']}"),
            "title": spec["title"],
            "title_hi": spec["title_hi"],
            "description": spec["description"],
            "description_hi": spec["description_hi"],
            "quiz_tier": spec["quiz_tier"],
            "paper_type": "CSAT",
            "subject_filter": "CSAT",
            "module_filter": None,
            "duration_seconds": spec["duration_seconds"] if max_batches == 0 else max(900, len(questions) * 90),
            "is_free_trial": spec["is_free_trial"],
            "question_ids": [q["id"] for q in questions],
            "created_at": now_iso,
            "release_date": now_iso,
        }
        out_path.write_text(json.dumps({"quizzes": [quiz_row], "questions": questions}, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"  [SAVED] {out_path.name} ({len(questions)}/{target_total} Qs)")
        time.sleep(1.5)

    return out_path


def main():
    parser = argparse.ArgumentParser(description="SahiTick CSAT Mock & Drill Generator (Pure Quant/Reasoning + RC)")
    parser.add_argument("--smoke", action="store_true", help="Fast 10-Q test on CSAT Mock #01")
    parser.add_argument("--launch-pack", action="store_true", help="Generate 2 Full CSAT Mocks (160 Qs) + 1 Free Sprint Drill (20 Qs)")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help="Gemini model name")
    args = parser.parse_args()

    if args.smoke:
        generate_csat_quiz(CSAT_PACK[0], args.model, max_batches=1)
    elif args.launch_pack:
        for spec in CSAT_PACK:
            generate_csat_quiz(spec, args.model)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()