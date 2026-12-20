import argparse
import json
import os
import sys
import time
from pathlib import Path
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
BANK_DIR = ROOT / "content_bank"
REPORT_PATH = BANK_DIR / "audit_report.txt"
load_dotenv(ROOT / ".env.local")

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or ""
DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if not API_KEY:
    print("[ERR] .env.local mein GEMINI_API_KEY missing hai.")
    sys.exit(1)


def call_gemini(prompt: str, model: str):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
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
                print(f"  [WARN] HTTP {r.status_code}: {r.text[:220]}")
                time.sleep(5 * attempt)
                continue
            text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            if isinstance(parsed, dict) and "results" in parsed:
                parsed = parsed["results"]
            if isinstance(parsed, list):
                return parsed
        except Exception as e:
            print(f"  [WARN] Attempt {attempt} error: {e}")
            time.sleep(5 * attempt)
    return []


def build_audit_prompt(batch: list) -> str:
    compact = []
    for q in batch:
        compact.append({
            "id": q["id"],
            "paper_type": q.get("paper_type"),
            "csat_category": q.get("csat_category"),
            "subject": q.get("subject"),
            "question_text": q.get("question_text"),
            "statements": q.get("statements", []),
            "options": q.get("options", []),
            "correct_option": q.get("correct_option"),
            "explanation": q.get("explanation"),
        })

    return f"""You are an ultra-strict UPSC CSE Prelims Fact-Checker and CSAT Mathematician auditing generated MCQs.

For EACH question in the input array:
1. If paper_type == "CSAT" and csat_category in ("QUANT", "REASONING"): independently re-solve the entire math/logic problem step-by-step. Verify the exact numeric/logical answer matches `correct_option` and `explanation`.
2. If paper_type == "GS_1" or csat_category == "READING_COMP": verify every constitutional article, amendment, economic/ecological/historical fact, each statement's `is_correct` boolean, and confirm `correct_option` logically matches the true/false statements (especially for "How many of the above" and Statement-I/II questions).
3. If the question is 100% accurate and internally consistent, return status "OK".
4. If there is ANY factual error, arithmetic mistake, wrong `correct_option`, or statement-to-option mismatch, return status "FIX" with the corrected fields ONLY where needed (plus clean natural UPSC Hindi `explanation_hi` if you update `explanation`).

INPUT QUESTIONS:
{json.dumps(compact, ensure_ascii=False)}

RETURN STRICT JSON ARRAY (one object per input question in the same order):
[
  {{
    "id": "same uuid",
    "status": "OK" or "FIX",
    "reason": "Short reason if FIX, else empty string",
    "correct_option": "A/B/C/D (only if FIX)",
    "statements_is_correct": [true, false] (optional boolean array matching statements order if FIX),
    "options": [{{"key":"A","text":"..."}},{{"key":"B","text":"..."}},{{"key":"C","text":"..."}},{{"key":"D","text":"..."}}] (ONLY if an option text itself had a typo/wrong value),
    "options_hi": [...] (ONLY if options was modified),
    "explanation": "Corrected English explanation (only if FIX)",
    "explanation_hi": "Corrected Hindi explanation (only if FIX)"
  }}
]"""


def audit_file(path: Path, model: str, report_lines: list, batch_size: int = 5):
    data = json.loads(path.read_text(encoding="utf-8"))
    questions = data.get("questions", [])
    if not questions:
        return

    print(f"\n=== Auditing {path.name} ({len(questions)} Qs) ===")
    by_id = {q["id"]: q for q in questions}
    fixed_count = 0

    for i in range(0, len(questions), batch_size):
        batch = questions[i : i + batch_size]
        print(f"  [AUDIT] Q{i + 1}-Q{min(i + batch_size, len(questions))}/{len(questions)}...")
        results = call_gemini(build_audit_prompt(batch), model)

        for res in results:
            if not isinstance(res, dict) or res.get("status") != "FIX":
                continue
            qid = res.get("id")
            if qid not in by_id:
                continue
            q = by_id[qid]
            reason = str(res.get("reason") or "Factual/logic correction").strip()
            old_ans = q.get("correct_option")

            new_ans = str(res.get("correct_option") or "").strip().upper()[:1]
            if new_ans in ("A", "B", "C", "D"):
                q["correct_option"] = new_ans

            flags = res.get("statements_is_correct")
            if isinstance(flags, list) and len(flags) == len(q.get("statements", [])):
                for s, fl in zip(q["statements"], flags):
                    s["is_correct"] = bool(fl)
                for s, fl in zip(q.get("statements_hi", []), flags):
                    s["is_correct"] = bool(fl)

            if isinstance(res.get("options"), list) and len(res["options"]) == 4:
                q["options"] = res["options"]
                if isinstance(res.get("options_hi"), list) and len(res["options_hi"]) == 4:
                    q["options_hi"] = res["options_hi"]

            if res.get("explanation"):
                q["explanation"] = str(res["explanation"]).strip()
            if res.get("explanation_hi"):
                q["explanation_hi"] = str(res["explanation_hi"]).strip()

            fixed_count += 1
            msg = f"  [FIXED] {path.name} | {qid} | {old_ans} -> {q['correct_option']} | {reason}"
            print(msg)
            report_lines.append(msg)

        time.sleep(1.0)

    if fixed_count > 0:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[DONE] {path.name}: {fixed_count}/{len(questions)} fixed.")
    report_lines.append(f"SUMMARY {path.name}: {fixed_count}/{len(questions)} fixed.")


def main():
    parser = argparse.ArgumentParser(description="SahiTick Generated Mock Fact-Checker & Math Auditor")
    parser.add_argument("--free-only", action="store_true", help="Audit all FREE generated mocks & drills first")
    parser.add_argument("--all", action="store_true", help="Audit ALL generated mocks & drills (skips official PYQs)")
    parser.add_argument("--file", type=str, help="Audit a single JSON file")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help="Gemini model name")
    args = parser.parse_args()

    targets = []
    if args.file:
        targets = [Path(args.file)]
    elif args.free_only or args.all:
        for p in sorted(BANK_DIR.glob("*.json")):
            if p.name.startswith("pyq_"):
                continue  # Official PYQs use locked UPSC keys
            data = json.loads(p.read_text(encoding="utf-8"))
            quizzes = data.get("quizzes", [])
            is_free = bool(quizzes and quizzes[0].get("is_free_trial"))
            if args.all or is_free:
                targets.append(p)
    else:
        parser.print_help()
        return

    report_lines = []
    for t in targets:
        audit_file(t, args.model, report_lines)

    REPORT_PATH.write_text("\n".join(report_lines) + "\n", encoding="utf-8")
    print(f"\n[REPORT SAVED] {REPORT_PATH}")


if __name__ == "__main__":
    main()