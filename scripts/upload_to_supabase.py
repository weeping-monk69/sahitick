import argparse
import json
import os
import sys
from pathlib import Path
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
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


def upload_file(file_path: Path):
    data = json.loads(file_path.read_text(encoding="utf-8"))
    questions = data.get("questions", [])
    quizzes = data.get("quizzes", [])
    if questions:
        upsert_batch("questions", questions)
    if quizzes:
        upsert_batch("quizzes", quizzes)
    print(f"[DONE] {file_path.name} ({len(quizzes)} quizzes, {len(questions)} questions)")


def main():
    parser = argparse.ArgumentParser(description="SahiTick Supabase Uploader")
    parser.add_argument("--file", type=str, help="Single JSON file path")
    parser.add_argument("--all", action="store_true", help="Upload all content_bank/*.json")
    args = parser.parse_args()

    if args.file:
        upload_file(Path(args.file))
    elif args.all:
        files = sorted((ROOT / "content_bank").glob("*.json"))
        if not files:
            print("[WARN] content_bank/ khali hai.")
            return
        for f in files:
            upload_file(f)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()