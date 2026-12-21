import argparse
import json
import os
import re
import sys
import time
from pathlib import Path
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
BANK_DIR = ROOT / "content_bank"
load_dotenv(ROOT / ".env.local")

SUPA_URL = (os.getenv("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
ANON_KEY = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY") or ""
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
PLACEHOLDER_RE = re.compile(r"^(?:Option\s+[ABCD]|TBD|N/?A|undefined|null)$", re.I)


def check_local_content():
    print("\n=== [1/5] DEEP CONTENT BANK & BILINGUAL QUALITY CHECK ===")
    files = sorted(BANK_DIR.glob("*.json"))
    if not files:
        print("  [FAIL] content_bank/ mein koi JSON file nahi mili.")
        return 1, 0

    total_q = 0
    issues = {
        "duplicate_stmt": [],
        "stmt_hi_mismatch": [],
        "missing_hindi_q": [],
        "missing_hindi_exp": [],
        "bad_or_placeholder_opts": [],
        "bad_answer": [],
        "empty_explanation": [],
        "csat_math_has_gs_signal": [],
        "csat_rc_short_passage": [],
        "duplicate_q_in_quiz": [],
        "quiz_id_mismatch": [],
    }

    for p in files:
        data = json.loads(p.read_text(encoding="utf-8"))
        qs = data.get("questions", [])
        quizzes = data.get("quizzes", [])
        q_ids = {q.get("id") for q in qs}
        total_q += len(qs)

        for qz in quizzes:
            missing_refs = [qid for qid in qz.get("question_ids", []) if qid not in q_ids]
            if missing_refs:
                issues["quiz_id_mismatch"].append(f"{p.name}: {len(missing_refs)} missing")

        seen_stems = set()
        for idx, q in enumerate(qs, 1):
            label = f"{p.name}#Q{q.get('question_number') or idx}"
            qt = str(q.get("question_text") or "").strip()
            qt_hi = str(q.get("question_text_hi") or "").strip()
            stmts = q.get("statements") or []
            stmts_hi = q.get("statements_hi") or []
            opts = q.get("options") or []
            opts_hi = q.get("options_hi") or []
            ans = str(q.get("correct_option") or "")
            exp = str(q.get("explanation") or "").strip()
            exp_hi = str(q.get("explanation_hi") or "").strip()

            stem_sig = re.sub(r"\s+", " ", qt.lower())[:90]
            if stem_sig and stem_sig in seen_stems:
                issues["duplicate_q_in_quiz"].append(label)
            seen_stems.add(stem_sig)

            if len(stmts) >= 2:
                s1 = str(stmts[0].get("text") or "").strip()
                if len(s1) >= 25 and s1[:30].lower() in qt.lower():
                    issues["duplicate_stmt"].append(label)

            if len(stmts) != len(stmts_hi):
                issues["stmt_hi_mismatch"].append(f"{label} ({len(stmts)} vs {len(stmts_hi)})")

            if not DEVANAGARI_RE.search(qt_hi):
                issues["missing_hindi_q"].append(label)

            if not DEVANAGARI_RE.search(exp_hi):
                issues["missing_hindi_exp"].append(label)

            valid_en = [
                o.get("key") for o in opts
                if isinstance(o, dict) and str(o.get("text") or "").strip()
                and not PLACEHOLDER_RE.match(str(o.get("text") or "").strip())
            ]
            valid_hi = [
                o.get("key") for o in opts_hi
                if isinstance(o, dict) and str(o.get("text") or "").strip()
                and not PLACEHOLDER_RE.match(str(o.get("text") or "").strip())
            ]
            if sorted(valid_en) != ["A", "B", "C", "D"] or sorted(valid_hi) != ["A", "B", "C", "D"]:
                issues["bad_or_placeholder_opts"].append(label)

            if ans not in ("A", "B", "C", "D"):
                issues["bad_answer"].append(f"{label} ({ans})")

            if len(exp) < 20:
                issues["empty_explanation"].append(label)

            if q.get("paper_type") == "CSAT":
                cat = q.get("csat_category")
                if cat in ("QUANT", "REASONING") and q.get("signal_tags"):
                    issues["csat_math_has_gs_signal"].append(label)
                if cat == "READING_COMP" and len(qt) < 160:
                    issues["csat_rc_short_passage"].append(f"{label} ({len(qt)} chars)")

    print(f"Scanned {len(files)} files | {total_q} local bilingual questions")
    critical_keys = {"bad_or_placeholder_opts", "bad_answer", "quiz_id_mismatch", "stmt_hi_mismatch"}
    fails = 0
    for k, vals in issues.items():
        if not vals:
            status = "PASS"
        elif k in critical_keys:
            status = "FAIL"
            fails += 1
        else:
            status = "WARN"
        sample = f" -> sample: {vals[:3]}" if vals else ""
        print(f"  [{status:4}] {k:24}: {len(vals)}{sample}")
    return fails, total_q


def check_live_supabase(session: requests.Session, local_total_q: int):
    print("\n=== [2/5] LIVE SUPABASE DATA INTEGRITY & SYNC CHECK ===")
    if not SUPA_URL or not ANON_KEY:
        print("  [SKIP] .env.local mein NEXT_PUBLIC_SUPABASE_URL ya ANON_KEY missing hai.")
        return 0, []

    headers = {
        "apikey": ANON_KEY,
        "Authorization": f"Bearer {ANON_KEY}",
        "Prefer": "count=exact",
    }
    fails = 0
    try:
        r_qz = session.get(
            f"{SUPA_URL}/rest/v1/quizzes?select=id,title,title_hi,paper_type,quiz_tier,is_free_trial,question_ids",
            headers=headers,
            timeout=20,
        )
        if r_qz.status_code != 200:
            print(f"  [FAIL] Quizzes API HTTP {r_qz.status_code}: {r_qz.text[:180]}")
            return 1, []
        quizzes = r_qz.json()
        gs1 = [q for q in quizzes if q.get("paper_type") == "GS_1"]
        csat = [q for q in quizzes if q.get("paper_type") == "CSAT"]
        free_qz = [q for q in quizzes if q.get("is_free_trial")]
        pro_qz = [q for q in quizzes if not q.get("is_free_trial")]
        empty_qz = [q["title"] for q in quizzes if not q.get("question_ids")]
        no_hi_title = [q["title"] for q in quizzes if not DEVANAGARI_RE.search(str(q.get("title_hi") or ""))]

        r_q = session.get(f"{SUPA_URL}/rest/v1/questions?select=id&limit=1", headers=headers, timeout=20)
        cr = r_q.headers.get("Content-Range", "0/0")
        live_total_qs = int(cr.split("/")[-1]) if "/" in cr and cr.split("/")[-1].isdigit() else -1

        print(f"  [PASS] Live Quizzes: {len(quizzes)} (GS_1: {len(gs1)}, CSAT: {len(csat)} | Free: {len(free_qz)}, Pro: {len(pro_qz)})")
        sync_tag = "PASS" if live_total_qs >= local_total_q else "WARN"
        print(f"  [{sync_tag}] Live Questions: {live_total_qs} (local content_bank: {local_total_q})")

        if empty_qz:
            print(f"  [FAIL] Empty quizzes (0 question_ids): {empty_qz[:3]}")
            fails += 1
        if no_hi_title:
            print(f"  [WARN] Quizzes missing Hindi title_hi: {len(no_hi_title)} -> {no_hi_title[:2]}")
        if not free_qz:
            print("  [FAIL] Koi bhi Free Trial quiz live nahi hai!")
            fails += 1

        # Verify first question_id of every quiz actually resolves in live questions table
        sample_ids = [q["question_ids"][0] for q in quizzes if q.get("question_ids")]
        if sample_ids:
            id_filter = ",".join(sample_ids)
            r_chk = session.get(
                f"{SUPA_URL}/rest/v1/questions?select=id&id=in.({id_filter})",
                headers=headers,
                timeout=20,
            )
            found = {row["id"] for row in r_chk.json()} if r_chk.status_code == 200 else set()
            broken = [i for i in sample_ids if i not in found]
            if broken:
                print(f"  [FAIL] {len(broken)} live quiz(zes) point to missing question_ids!")
                fails += 1
            else:
                print(f"  [PASS] Pointer integrity verified across all {len(sample_ids)} live quizzes")

        return fails, quizzes
    except Exception as e:
        print(f"  [FAIL] Supabase connection error: {e}")
        return 1, []


def check_rls_security(session: requests.Session):
    print("\n=== [3/5] SUPABASE PUBLIC SECURITY / RLS LEAK CHECK ===")
    if not SUPA_URL or not ANON_KEY:
        print("  [SKIP] Supabase env missing.")
        return 0

    headers = {"apikey": ANON_KEY, "Authorization": f"Bearer {ANON_KEY}"}
    sensitive_tables = [
        "profiles",
        "payments",
        "orders",
        "subscriptions",
        "quiz_attempts",
        "attempts",
        "mistake_vault",
        "user_mistakes",
    ]
    fails = 0
    checked = 0
    for tbl in sensitive_tables:
        try:
            r = session.get(f"{SUPA_URL}/rest/v1/{tbl}?select=*&limit=2", headers=headers, timeout=15)
            if r.status_code == 404:
                continue  # Table doesn't exist in this schema
            checked += 1
            if r.status_code in (401, 403):
                print(f"  [PASS] {tbl:16}: blocked for anonymous (HTTP {r.status_code})")
            elif r.status_code == 200:
                rows = r.json()
                if len(rows) == 0:
                    print(f"  [PASS] {tbl:16}: 0 rows exposed to anonymous (RLS active)")
                else:
                    print(f"  [FAIL] {tbl:16}: PUBLIC LEAK! {len(rows)}+ row(s) readable with ANON_KEY!")
                    fails += 1
        except Exception as e:
            print(f"  [WARN] {tbl:16}: check error ({e})")

    if checked == 0:
        print("  [INFO] Standard private table names not exposed on REST endpoint (good).")
    return fails


def check_live_routes(session: requests.Session, base_url: str, quizzes: list):
    base_url = base_url.rstrip("/")
    print(f"\n=== [4/5] LIVE WEBSITE ROUTES, QUIZ TYPES & LATENCY ({base_url}) ===")

    routes = ["/", "/tests", "/pricing"]

    # Pick representative quizzes: Free GS-1 Mock, Free GS-1 PYQ, Free CSAT, and 1 Pro Quiz
    picks = [
        ("Free GS-1 Mock", next((q for q in quizzes if q.get("paper_type") == "GS_1" and q.get("quiz_tier") == "FULL_MOCK" and q.get("is_free_trial")), None)),
        ("Free GS-1 PYQ",  next((q for q in quizzes if q.get("paper_type") == "GS_1" and q.get("quiz_tier") == "PYQ_ARCHIVE" and q.get("is_free_trial")), None)),
        ("Free CSAT",      next((q for q in quizzes if q.get("paper_type") == "CSAT" and q.get("is_free_trial")), None)),
        ("Pro Quiz Gate",  next((q for q in quizzes if not q.get("is_free_trial")), None)),
    ]
    for label, qz in picks:
        if qz:
            routes.append((f"/quiz/{qz['id']}", label))

    fails = 0
    home_html = ""
    for item in routes:
        route, label = item if isinstance(item, tuple) else (item, item)
        url = f"{base_url}{route}"
        t0 = time.perf_counter()
        try:
            r = session.get(url, timeout=20, allow_redirects=True)
            ms = int((time.perf_counter() - t0) * 1000)
            body = r.text
            if route == "/":
                home_html = body
            crashed = (
                "Application error:" in body
                or "Unhandled Runtime Error" in body
                or ("__next_error__" in body and r.status_code >= 500)
            )
            if r.status_code == 200 and not crashed:
                speed_note = " (SLOW)" if ms > 3000 else ""
                print(f"  [PASS] {r.status_code} | {ms:4d}ms | {label:16} -> {route}{speed_note}")
            else:
                print(f"  [FAIL] {r.status_code} | {ms:4d}ms | {label:16} -> {route} (crashed={crashed})")
                fails += 1
        except Exception as e:
            print(f"  [FAIL] {label:16} -> {route} ({e})")
            fails += 1
    return fails, home_html


def check_seo_and_launch_readiness(home_html: str):
    print("\n=== [5/5] LAUNCH SHARE PREVIEW (WHATSAPP/TELEGRAM) & PROD SANITY ===")
    if not home_html:
        print("  [SKIP] Home HTML unavailable.")
        return 1

    fails = 0
    m_title = re.search(r"<title[^>]*>(.*?)</title>", home_html, re.I | re.S)
    title = re.sub(r"\s+", " ", m_title.group(1)).strip() if m_title else ""
    has_og_title = bool(re.search(r'property=["\']og:title["\']', home_html, re.I))
    has_og_desc = bool(re.search(r'property=["\']og:description["\']', home_html, re.I))
    has_localhost = bool(re.search(r"https?://localhost:\d+", home_html, re.I))
    has_hindi_or_brand = ("SahiTick" in home_html) or bool(DEVANAGARI_RE.search(home_html))

    print(f"  [{'PASS' if title else 'WARN'}] <title>        : {title[:70] or 'MISSING'}")
    print(f"  [{'PASS' if has_og_title else 'WARN'}] og:title       : {'Present' if has_og_title else 'Missing (WhatsApp preview plain hoga)'}")
    print(f"  [{'PASS' if has_og_desc else 'WARN'}] og:description : {'Present' if has_og_desc else 'Missing'}")
    print(f"  [{'PASS' if has_hindi_or_brand else 'WARN'}] Brand/Hindi SSR: {'Detected' if has_hindi_or_brand else 'Check client hydration'}")
    if has_localhost:
        print("  [FAIL] Production HTML mein 'localhost' URL leak mila!")
        fails += 1
    else:
        print("  [PASS] Zero localhost URL leaks in production HTML")
    return fails


def main():
    parser = argparse.ArgumentParser(description="SahiTick 5-Layer Pre-Launch QA Suite")
    parser.add_argument("--url", type=str, default="https://sahitick.in", help="Site URL (or http://localhost:3000)")
    args = parser.parse_args()

    session = requests.Session()
    session.headers.update({"User-Agent": "SahiTick-QA-Bot/1.0"})

    f1, local_q = check_local_content()
    f2, quizzes = check_live_supabase(session, local_q)
    f3 = check_rls_security(session)
    f4, home_html = check_live_routes(session, args.url, quizzes)
    f5 = check_seo_and_launch_readiness(home_html)

    total_fails = f1 + f2 + f3 + f4 + f5
    print("\n========================================================")
    if total_fails == 0:
        print("OVERALL VERDICT: READY TO LAUNCH [ALL 5 LAYERS PASSED]")
    else:
        print(f"OVERALL VERDICT: {total_fails} CRITICAL ISSUE(S) FOUND — FIX FIRST")
    print("========================================================")
    sys.exit(1 if total_fails else 0)


if __name__ == "__main__":
    main()