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
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from taxonomy_registry import (
    format_slug_catalog_for_prompt,
    load_canonical_taxonomy,
    resolve_subject_slug,
    validate_micro_theme_slug,
)

OUT_DIR = ROOT / "content_bank"
OUT_DIR.mkdir(exist_ok=True)
load_dotenv(ROOT / ".env.local")

CANONICAL_MICRO_THEMES, _ = load_canonical_taxonomy()
print(f"[INFO] Loaded {len(CANONICAL_MICRO_THEMES)} canonical GS-1 micro-themes from data/seeds/gs1-full-taxonomy.json")

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or ""
DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

if not API_KEY:
    print("[ERR] .env.local mein GEMINI_API_KEY add karo pehle.")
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
        codes = re.findall(r"code\s*:\s*['\"]([A-Z0-9_]+)['\"]", txt)
        if codes:
            return list(dict.fromkeys(codes))
    return ["EXTREME_WORD", "SWAP_TRAP", "PARTIAL_TRUTH", "CONCEPT_ANCHOR"]


VALID_SIGNALS = load_valid_signal_codes()
print(f"[INFO] Loaded {len(VALID_SIGNALS)} SignalCodes from lib/signals.ts: {VALID_SIGNALS}")

# Authentic UPSC CSE GS-1 100-Q Subject Blueprint (10 batches x 10 Qs)
FULL_MOCK_BLUEPRINT = [
    ("Polity", "Constitutional Framework & Rights", 10),
    ("Polity", "Parliament, Executive & Judiciary", 10),
    ("Economy", "Monetary Policy, Banking & Inflation", 10),
    ("Economy", "Fiscal Policy, External Sector & Markets", 10),
    ("Environment", "Biodiversity, Protected Areas & Species", 10),
    ("Environment", "Climate Conventions, Pollution & Ecology", 10),
    ("History", "Ancient India, Medieval & Art-Culture", 10),
    ("History", "Modern Indian Freedom Struggle", 10),
    ("Geography", "Indian & World Physical/Mapping Geography", 10),
    ("Science & Tech", "Emerging Tech, Space, Biotech & IR/Bodies", 10),
]

LAUNCH_PACK = [
    {
        "slug": "mock_01_free_diagnostic",
        "title": "SahiTick Signature Full Mock #01 — Baseline Diagnostic (GS-1)",
        "title_hi": "SahiTick सिग्नेचर फुल मॉक #01 — बेसलाइन डायग्नोस्टिक (GS-1)",
        "description": "Free flagship UPSC CSE Prelims GS-1 simulation calibrated across Must-Do anchors, 50-50 elimination traps, and Bouncers with 8-Signal diagnostics.",
        "description_hi": "फ्री UPSC CSE Prelims GS-1 फुल मॉक — Must-Do, 50-50 एलिमिनेशन ट्रैप और Bouncer सवालों के साथ पूरा 8-Signal ऑडिट।",
        "quiz_tier": "FULL_MOCK",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": True,
        "duration_seconds": 7200,
        "theme": "Balanced UPSC Prelims GS-1 foundational + statement traps (2023-2026 style)",
        "blueprint": FULL_MOCK_BLUEPRINT,
    },
    {
        "slug": "mock_02_pro_elimination",
        "title": "SahiTick Signature Full Mock #02 — Statement & Pair Traps (GS-1)",
        "title_hi": "SahiTick सिग्नेचर फुल मॉक #02 — कथन और युग्म ट्रैप (GS-1)",
        "description": "High-fidelity UPSC pattern full mock heavy on 'How many pairs/statements' and Statement I–II reasoning traps.",
        "description_hi": "UPSC के नए पैटर्न पर आधारित फुल मॉक — 'कितने युग्म/कथन सही हैं' और Statement I–II ट्रैप पर फोकस।",
        "quiz_tier": "FULL_MOCK",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": False,
        "duration_seconds": 7200,
        "theme": "UPSC 2023-2026 pair-counting & Statement-I/II assertion-reason elimination discipline",
        "blueprint": FULL_MOCK_BLUEPRINT,
    },
    {
        "slug": "mock_03_pro_pyq_peripheral",
        "title": "SahiTick Signature Full Mock #03 — Around-PYQ Peripheral Angles (GS-1)",
        "title_hi": "SahiTick सिग्नेचर फुल मॉक #03 — PYQ से जुड़े पेरिफेरल सवाल (GS-1)",
        "description": "Built strictly around high-repeat UPSC 2011–2025 PYQ concept clusters and untested peripheral options.",
        "description_hi": "2011–2025 के सबसे ज़्यादा रिपीट होने वाले PYQ टॉपिक्स और उनके छिपे हुए एंगल्स पर आधारित फुल मॉक।",
        "quiz_tier": "FULL_MOCK",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": False,
        "duration_seconds": 7200,
        "theme": "Peripheral angles of recurring UPSC PYQ themes (Parliament, RBI, Ramsar, Buddhism, Rivers, Acts)",
        "blueprint": FULL_MOCK_BLUEPRINT,
    },
    {
        "slug": "mock_04_pro_risk_calibration",
        "title": "SahiTick Signature Full Mock #04 — 50-50 & Bouncer Discipline (GS-1)",
        "title_hi": "SahiTick सिग्नेचर फुल मॉक #04 — 50-50 और Bouncer डिसिप्लिन (GS-1)",
        "description": "Stress-tests your skip discipline on ego-trap Bouncers and time control on dense multi-statement questions.",
        "description_hi": "कठिन Bouncer सवालों को छोड़ने और 50-50 सवालों में सही रिस्क लेने के डिसिप्लिन का फुल टेस्ट।",
        "quiz_tier": "FULL_MOCK",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": False,
        "duration_seconds": 7200,
        "theme": "Higher Bouncer ratio and subtle constitutional/economic scope-swap traps",
        "blueprint": FULL_MOCK_BLUEPRINT,
    },
    {
        "slug": "mock_05_pro_ca_static_fusion",
        "title": "SahiTick Signature Full Mock #05 — Static + Current Affairs Fusion (GS-1)",
        "title_hi": "SahiTick सिग्नेचर फुल मॉक #05 — स्टैटिक + करंट अफेयर्स फ्यूज़न (GS-1)",
        "description": "Backward-linked 2025–2026 current affairs fused with core NCERT and standard textbook fundamentals.",
        "description_hi": "2025–2026 के ज़रूरी करंट अफेयर्स और कोर स्टैटिक कॉन्सेप्ट्स का सटीक UPSC कॉम्बिनेशन।",
        "quiz_tier": "FULL_MOCK",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": False,
        "duration_seconds": 7200,
        "theme": "2025-2026 current developments linked backward to static constitutional, ecological, and economic principles",
        "blueprint": FULL_MOCK_BLUEPRINT,
    },
    {
        "slug": "drill_01_free_around_pyq",
        "title": "Around-PYQ Sprint Drill #01 — Polity & Economy Traps",
        "title_hi": "Around-PYQ स्प्रिंट ड्रिल #01 — राजव्यवस्था और अर्थव्यवस्था ट्रैप्स",
        "description": "Free 20-question rapid elimination drill built on the highest-leakage UPSC PYQ traps.",
        "description_hi": "फ्री 20 सवालों का तेज़ एलिमिनेशन ड्रिल — सबसे ज़्यादा गलत होने वाले PYQ ट्रैप्स पर।",
        "quiz_tier": "MINI_DRILL",
        "source_type": "STATIC_AROUND_PYQ",
        "is_free_trial": True,
        "duration_seconds": 1500,
        "theme": "High-yield Polity & Economy PYQ trap mechanics",
        "blueprint": [
            ("Polity", "Parliamentary Procedures & Constitutional Bodies", 10),
            ("Economy", "Inflation, RBI Tools & External Sector", 10),
        ],
    },
    {
        "slug": "module_01_polity_deep",
        "title": "Module Deep-Dive — Indian Polity Core & Amendments",
        "title_hi": "मॉड्यूल डीप-डाइव — भारतीय राजव्यवस्था और संशोधन",
        "description": "30-question targeted Polity module auditing Articles, Amendments, Federalism, and Judiciary.",
        "description_hi": "30 सवालों का टारगेटेड Polity मॉड्यूल — अनुच्छेद, संविधान संशोधन, संघवाद और न्यायपालिका।",
        "quiz_tier": "MODULE_TEST",
        "source_type": "STATIC_AROUND_PYQ",
        "subject_filter": "Polity",
        "module_filter": "Constitutional Core",
        "is_free_trial": True,
        "duration_seconds": 2100,
        "theme": "Deep Laxmikanth + Bare Constitution Prelims precision",
        "blueprint": [
            ("Polity", "Fundamental Rights, DPSP & Basic Structure", 10),
            ("Polity", "Union Executive, Parliament & Anti-Defection", 10),
            ("Polity", "Supreme Court, Centre-State & Local Bodies", 10),
        ],
    },
    {
        "slug": "weekly_ca_01_dec2026",
        "title": "Weekly CA Backward-Linkage Drill — December 2026",
        "title_hi": "वीकली CA बैकवर्ड-लिंकेज ड्रिल — दिसंबर 2026",
        "description": "20-question current affairs drill linking recent 2026 policy, environment, and global events to static UPSC concepts.",
        "description_hi": "20 सवालों का करंट अफेयर्स ड्रिल — हालिया 2026 की खबरों को स्टैटिक UPSC कॉन्सेप्ट्स से जोड़कर।",
        "quiz_tier": "WEEKLY_CA",
        "source_type": "WEEKLY_CA",
        "is_free_trial": True,
        "duration_seconds": 1500,
        "theme": "2026 Economy, Environment, Science & IR current affairs linked to static UPSC theory",
        "blueprint": [
            ("Economy", "2026 Monetary, Trade & Policy Developments", 10),
            ("Environment", "2026 Climate, Wildlife & Science Developments", 10),
        ],
    },
]


def call_gemini(prompt: str, model: str) -> list:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.35,
            "responseMimeType": "application/json",
        },
    }
    for attempt in range(1, 5):
        try:
            r = requests.post(url, json=payload, timeout=120)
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
            print(f"  [WARN] Empty/unexpected JSON structure on attempt {attempt}")
        except Exception as e:
            print(f"  [WARN] Attempt {attempt} error: {e}")
            time.sleep(5 * attempt)
    raise RuntimeError("Gemini API failed after 4 retries.")


def select_subject_filters_for_batch(subject: str, module_name: str) -> list:
    filters = []
    primary = resolve_subject_slug(subject)
    if primary:
        filters.append(primary)
    mod_lower = module_name.lower()
    if "ir" in mod_lower or "international" in mod_lower or "bodies" in mod_lower:
        if "international-relations-ca" not in filters:
            filters.append("international-relations-ca")
    if "science" in mod_lower and "science-technology" not in filters:
        filters.append("science-technology")
    if "policy" in mod_lower and "2026" in mod_lower and "international-relations-ca" not in filters:
        filters.append("international-relations-ca")
    return filters


def build_prompt(subject: str, module_name: str, count: int, theme: str, mock_label: str) -> str:
    subject_filters = select_subject_filters_for_batch(subject, module_name)
    slug_catalog = format_slug_catalog_for_prompt(subject_filters)
    example_slug = next(
        (
            slug
            for slug, rec in CANONICAL_MICRO_THEMES.items()
            if not subject_filters or rec["subject_slug"] in subject_filters
        ),
        "parliament-sessions-motions-bills",
    )

    return f"""You are a senior UPSC CSE Prelims question-setter and fact-checker creating original, 100% factually verified GS Paper-I MCQs for SahiTick.

TASK: Generate EXACTLY {count} original UPSC CSE Prelims GS-1 questions for:
- Mock/Test: {mock_label}
- Subject: {subject}
- Module: {module_name}
- Focus Theme: {theme}

STRICT QUALITY & ACCURACY RULES:
1. ZERO factual errors, ZERO ambiguous or disputed answer keys. Stick strictly to verifiable NCERT, Constitution of India, Laxmikanth, RBI/Economic Survey basics, official wildlife/geography facts, and verified 2025-2026 developments.
2. Authentic UPSC Prelims mix across the {count} questions:
   - ~40% MUST_DO (peer_accuracy 68-86), ~40% FIFTY_FIFTY (peer_accuracy 38-58), ~20% BOUNCER (peer_accuracy 16-32).
   - Mix classic statement questions (2 or 3 statements), "How many of the above statements/pairs are correct?", Statement-I / Statement-II, and crisp direct conceptual questions.
   - CRITICAL (NO DUPLICATION): For multi-statement questions, NEVER put the numbered statements (1., 2., 3.) inside `question_text` or `question_text_hi`. Put ONLY the short lead-in + closing question in `question_text` (e.g., "Consider the following statements regarding Fundamental Duties. How many of the above statements are correct?") and put the actual statements ONLY inside `statements` / `statements_hi`. For single direct questions with no numbered statements, keep `statements` as `[]`.
3. BILINGUAL QUALITY: Provide crisp, natural exam-standard Hindi (`question_text_hi`, `statements_hi`, `options_hi`, `explanation_hi`, `trap_keywords_hi`) matching official UPSC Hindi paper style.
4. `micro_theme_slug`: REQUIRED. Pick EXACTLY ONE canonical slug verbatim from the allowed catalog below. NEVER invent or alter a slug.
5. `signal_tags`: Pick 1 to 2 codes STRICTLY from this exact list: {json.dumps(VALID_SIGNALS)}
6. `trap_keywords`: 1 to 3 exact tricky words/phrases appearing in the question/statements (e.g. "only", "exclusively", "all", swapped ministry/body names).
7. `explanation`: Concise 3-4 line UPSC post-mortem stating clearly why each statement is right/wrong and the elimination anchor.

ALLOWED CANONICAL MICRO-THEME SLUGS FOR THIS BATCH:
{slug_catalog}

RETURN STRICT JSON: an array of EXACTLY {count} objects with these exact keys:
[
  {{
    "micro_theme_slug": "{example_slug}",
    "topic": "Short specific topic",
    "concept_cluster": "Core UPSC concept cluster",
    "peripheral_angles": ["Related angle 1", "Related angle 2", "Related angle 3"],
    "question_text": "English question stem...",
    "question_text_hi": "Hindi question stem...",
    "statements": [{{"id": "1", "text": "Statement 1 in English", "is_correct": true}}],
    "statements_hi": [{{"id": "1", "text": "Statement 1 in Hindi", "is_correct": true}}],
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
    "explanation": "Clear English explanation...",
    "explanation_hi": "Clear Hindi explanation...",
    "selection_tier": "FIFTY_FIFTY",
    "trap_keywords": ["only", "Constitutional body"],
    "trap_keywords_hi": ["केवल", "संवैधानिक निकाय"],
    "peer_accuracy": 46.5,
    "signal_tags": ["{VALID_SIGNALS[0]}"]
  }}
]
"""


def normalize_options(opts, fallback_prefix="Option"):
    out = []
    by_key = {}
    if isinstance(opts, list):
        for item in opts:
            if isinstance(item, dict):
                k = str(item.get("key", "")).strip().upper()[:1]
                t = str(item.get("text", "")).strip()
                if k in ("A", "B", "C", "D") and t:
                    by_key[k] = t
    for k in ("A", "B", "C", "D"):
        out.append({"key": k, "text": by_key.get(k, f"{fallback_prefix} {k}")})
    return out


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


def normalize_question(raw: dict, spec: dict, subject: str, module_name: str, q_num: int, now_iso: str) -> dict:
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

    raw_sigs = raw.get("signal_tags") or []
    sigs = [str(s).strip() for s in raw_sigs if str(s).strip() in VALID_SIGNALS][:2]
    if not sigs:
        sigs = [VALID_SIGNALS[0]]

    stmts = normalize_statements(raw.get("statements", []))
    stmts_hi = normalize_statements(raw.get("statements_hi", []))
    if len(stmts_hi) != len(stmts):
        stmts_hi = stmts

    periph = [str(x).strip() for x in (raw.get("peripheral_angles") or []) if str(x).strip()][:4]
    if not periph:
        periph = [module_name, subject]

    canonical_mt = validate_micro_theme_slug(
        raw.get("micro_theme_slug"),
        context=f"{spec['slug']} Q{q_num}",
    )

    traps = [str(x).strip() for x in (raw.get("trap_keywords") or []) if str(x).strip()][:4]
    traps_hi = [str(x).strip() for x in (raw.get("trap_keywords_hi") or []) if str(x).strip()][:4]

    return {
        "id": det_uuid(f"{spec['slug']}:q{q_num:03d}"),
        "paper_type": "GS_1",
        "source_type": spec["source_type"],
        "exam_source": "GENERATED",
        "parent_pyq_id": None,
        "year": 2026,
        "subject": canonical_mt["subject_display"] or subject,
        "subject_slug": canonical_mt["subject_slug"],
        "theme_slug": canonical_mt["theme_slug"],
        "micro_theme_slug": canonical_mt["slug"],
        "module_name": module_name,
        "topic": str(raw.get("topic") or module_name).strip()[:120],
        "concept_cluster": str(raw.get("concept_cluster") or module_name).strip()[:140],
        "peripheral_angles": periph,
        "csat_category": None,
        "question_text": strip_duplicate_statements(str(raw.get("question_text", "")).strip(), stmts, is_hi=False),
        "question_text_hi": strip_duplicate_statements(str(raw.get("question_text_hi") or raw.get("question_text", "")).strip(), stmts_hi, is_hi=True),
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


def generate_quiz(spec: dict, model: str, max_batches: int = 0):
    out_path = OUT_DIR / f"{spec['slug']}.json"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    blueprint = spec["blueprint"][:max_batches] if max_batches > 0 else spec["blueprint"]

    existing_qs = []
    if out_path.exists():
        saved = json.loads(out_path.read_text(encoding="utf-8"))
        existing_qs = saved.get("questions", [])

    target_total = sum(b[2] for b in blueprint)
    if len(existing_qs) >= target_total:
        print(f"[SKIP] {spec['slug']} already complete ({len(existing_qs)}/{target_total} Qs).")
        return out_path

    questions = list(existing_qs)
    q_cursor = 0

    print(f"\n=== Generating {spec['slug']} (target: {target_total} Qs) ===")
    for idx, (subject, module_name, count) in enumerate(blueprint, 1):
        batch_end = q_cursor + count
        if len(questions) >= batch_end:
            print(f"  [RESUME] Batch {idx}/{len(blueprint)} ({subject}) already done.")
            q_cursor = batch_end
            continue

        print(f"  [GEN] Batch {idx}/{len(blueprint)}: {subject} - {module_name} ({count} Qs)...")
        prompt = build_prompt(subject, module_name, count, spec["theme"], spec["title"])
        raw_list = call_gemini(prompt, model)

        for i, raw in enumerate(raw_list[:count]):
            q_num = q_cursor + i + 1
            questions.append(normalize_question(raw, spec, subject, module_name, q_num, now_iso))

        q_cursor = len(questions)
        quiz_row = {
            "id": det_uuid(f"quiz:{spec['slug']}"),
            "title": spec["title"],
            "title_hi": spec["title_hi"],
            "description": spec["description"],
            "description_hi": spec["description_hi"],
            "quiz_tier": spec["quiz_tier"],
            "paper_type": "GS_1",
            "subject_filter": spec.get("subject_filter"),
            "module_filter": spec.get("module_filter"),
            "duration_seconds": spec["duration_seconds"] if max_batches == 0 else max(600, len(questions) * 72),
            "is_free_trial": spec["is_free_trial"],
            "question_ids": [q["id"] for q in questions],
            "created_at": now_iso,
            "release_date": now_iso,
        }
        payload = {"quizzes": [quiz_row], "questions": questions}
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"  [SAVED] {out_path.name} ({len(questions)}/{target_total} Qs)")
        time.sleep(1.5)

    return out_path


def main():
    parser = argparse.ArgumentParser(description="SahiTick Signature Mock & Drill Generator")
    parser.add_argument("--smoke", action="store_true", help="Fast 10-Q test on Mock #01 to verify pipeline")
    parser.add_argument("--only", type=str, help="Generate only one quiz by slug (e.g. mock_01_free_diagnostic)")
    parser.add_argument("--launch-pack", action="store_true", help="Generate all 5 Full Mocks + Drills + Module + Weekly CA")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help="Gemini model name")
    args = parser.parse_args()

    if args.smoke:
        generate_quiz(LAUNCH_PACK[0], args.model, max_batches=1)
    elif args.only:
        matches = [s for s in LAUNCH_PACK if s["slug"] == args.only]
        if not matches:
            print("[ERR] Unknown slug. Available:", [s["slug"] for s in LAUNCH_PACK])
            sys.exit(1)
        generate_quiz(matches[0], args.model)
    elif args.launch_pack:
        for spec in LAUNCH_PACK:
            generate_quiz(spec, args.model)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()