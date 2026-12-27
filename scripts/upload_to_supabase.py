import argparse
import json
import os
import sys
from pathlib import Path
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from taxonomy_registry import load_canonical_taxonomy, validate_micro_theme_slug

load_dotenv(ROOT / ".env.local")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL", "").rstrip("/")
SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

if not SUPABASE_URL or not SERVICE_KEY:
    print("[ERR] .env.local mein NEXT_PUBLIC_SUPABASE_URL ya SUPABASE_SERVICE_ROLE_KEY missing hai.")
    sys.exit(1)

HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "resolution=merge-duplicates,return=minimal",
}

READ_HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Accept": "application/json",
}

TRANSIENT_TAXONOMY_KEYS = ("micro_theme_slug", "theme_slug", "subject_slug")


def fetch_all_rows(table: str, select: str) -> list:
    rows = []
    page_size = 1000
    offset = 0
    while True:
        headers = {
            **READ_HEADERS,
            "Range-Unit": "items",
            "Range": f"{offset}-{offset + page_size - 1}",
        }
        r = requests.get(
            f"{SUPABASE_URL}/rest/v1/{table}?select={select}",
            headers=headers,
            timeout=45,
        )
        if r.status_code not in (200, 206):
            raise RuntimeError(
                f"Failed fetching taxonomy table '{table}': HTTP {r.status_code} {r.text[:250]}"
            )
        batch = r.json()
        if not isinstance(batch, list):
            break
        rows.extend(batch)
        if len(batch) < page_size:
            break
        offset += page_size
    return rows


def load_db_taxonomy_lookup() -> dict:
    """Resolve canonical micro_theme_slug -> (subject_id, theme_id, micro_theme_id)."""
    canonical_by_slug, _ = load_canonical_taxonomy()
    themes = fetch_all_rows("themes", "id,slug,subject_id")
    micro_themes = fetch_all_rows("micro_themes", "id,slug,theme_id")

    theme_subject_map = {str(t["id"]): str(t["subject_id"]) for t in themes}
    by_slug = {}
    by_id = {}

    for mt in micro_themes:
        mt_id = str(mt["id"])
        mt_slug = str(mt["slug"]).strip()
        theme_id = str(mt["theme_id"])
        subject_id = theme_subject_map.get(theme_id)
        if not subject_id:
            continue
        entry = {
            "slug": mt_slug,
            "micro_theme_id": mt_id,
            "theme_id": theme_id,
            "subject_id": subject_id,
        }
        by_slug[mt_slug] = entry
        by_id[mt_id] = entry

    print(
        f"[INFO] Loaded {len(canonical_by_slug)} canonical GS-1 micro-themes "
        f"({len(by_slug)} seeded in Supabase)."
    )
    return {"by_slug": by_slug, "by_id": by_id}


def prepare_and_validate_questions(questions: list, source_name: str, db_lookup: dict) -> list:
    prepared = []
    by_slug = db_lookup["by_slug"]
    by_id = db_lookup["by_id"]

    for idx, raw_q in enumerate(questions, 1):
        row = dict(raw_q)
        paper_type = str(row.get("paper_type") or "GS_1").strip().upper()
        q_ref = f"{source_name} question #{idx} (id={row.get('id', 'unknown')})"

        if paper_type != "CSAT":
            raw_slug = row.get("micro_theme_slug")
            existing_mt_id = row.get("micro_theme_id")

            if raw_slug is not None and str(raw_slug).strip():
                canonical_mt = validate_micro_theme_slug(str(raw_slug).strip(), context=q_ref)
                db_entry = by_slug.get(canonical_mt["slug"])
                if not db_entry:
                    raise RuntimeError(
                        f"[{q_ref}] Valid canonical slug '{canonical_mt['slug']}' is not seeded "
                        "in Supabase 'micro_themes' table yet. Run `npm run seed:taxonomy` first."
                    )
                row["subject_id"] = db_entry["subject_id"]
                row["theme_id"] = db_entry["theme_id"]
                row["micro_theme_id"] = db_entry["micro_theme_id"]
            elif existing_mt_id:
                db_entry = by_id.get(str(existing_mt_id))
                if not db_entry:
                    raise ValueError(
                        f"[{q_ref}] Unknown micro_theme_id '{existing_mt_id}' not found in Supabase 'micro_themes'."
                    )
                validate_micro_theme_slug(db_entry["slug"], context=q_ref)
                row["subject_id"] = row.get("subject_id") or db_entry["subject_id"]
                row["theme_id"] = row.get("theme_id") or db_entry["theme_id"]
            else:
                raise ValueError(
                    f"[{q_ref}] GS-1 question is missing 'micro_theme_slug' (and 'micro_theme_id'). "
                    "Every GS-1 question must classify strictly to one of the 242 canonical slugs in "
                    "data/seeds/gs1-full-taxonomy.json."
                )

        for transient_key in TRANSIENT_TAXONOMY_KEYS:
            row.pop(transient_key, None)

        prepared.append(row)

    return prepared


def upsert_batch(table: str, rows: list, batch_size: int = 40):
    total = 0
    for i in range(0, len(rows), batch_size):
        chunk = rows[i : i + batch_size]
        r = requests.post(
            f"{SUPABASE_URL}/rest/v1/{table}",
            headers=HEADERS,
            data=json.dumps(chunk, ensure_ascii=False).encode("utf-8"),
            timeout=45,
        )
        if r.status_code not in (200, 201, 204):
            print(f"[ERR] Upsert failed on '{table}' (batch {i}): {r.status_code}\n{r.text}")
            sys.exit(1)
        total += len(chunk)
    print(f"[OK] Upserted {total} rows into '{table}'.")


def upload_file(file_path: Path, db_lookup: dict):
    data = json.loads(file_path.read_text(encoding="utf-8"))
    questions = data.get("questions", [])
    quizzes = data.get("quizzes", [])
    if questions:
        validated_questions = prepare_and_validate_questions(
            questions, file_path.name, db_lookup
        )
        upsert_batch("questions", validated_questions)
    if quizzes:
        upsert_batch("quizzes", quizzes)
    print(f"[DONE] {file_path.name} ({len(quizzes)} quizzes, {len(questions)} questions)")


def main():
    parser = argparse.ArgumentParser(description="SahiTick Supabase Uploader")
    parser.add_argument("--file", type=str, help="Single JSON file path")
    parser.add_argument("--all", action="store_true", help="Upload all content_bank/*.json")
    args = parser.parse_args()

    if not args.file and not args.all:
        parser.print_help()
        return

    db_lookup = load_db_taxonomy_lookup()

    if args.file:
        upload_file(Path(args.file), db_lookup)
    elif args.all:
        files = sorted((ROOT / "content_bank").glob("*.json"))
        if not files:
            print("[WARN] content_bank/ khali hai.")
            return
        for f in files:
            upload_file(f, db_lookup)


if __name__ == "__main__":
    main()