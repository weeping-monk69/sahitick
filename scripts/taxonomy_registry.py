"""Canonical GS-1 242 atomic micro-theme taxonomy loader & strict validator.

Single source of truth: ``data/seeds/gs1-full-taxonomy.json``.
Every GS-1 Python ingestion, mock generation, and Supabase upload script must
validate micro-theme slugs through this module so no unknown or drifted slugs
can ever enter content_bank/ or Supabase.
"""

from __future__ import annotations

import difflib
import json
from functools import lru_cache
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

ROOT = Path(__file__).resolve().parent.parent
TAXONOMY_PATH = ROOT / "data" / "seeds" / "gs1-full-taxonomy.json"

# Maps human / script subject labels to canonical subject slugs in gs1-full-taxonomy.json
SUBJECT_SLUG_ALIASES: Dict[str, str] = {
    "polity": "indian-polity",
    "indian polity": "indian-polity",
    "indian-polity": "indian-polity",
    "economy": "indian-economy",
    "indian economy": "indian-economy",
    "indian-economy": "indian-economy",
    "environment": "environment-ecology",
    "environment & ecology": "environment-ecology",
    "environment and ecology": "environment-ecology",
    "environment-ecology": "environment-ecology",
    "geography": "geography",
    "history": "history-art-culture",
    "history & art-culture": "history-art-culture",
    "history, art & culture": "history-art-culture",
    "history-art-culture": "history-art-culture",
    "science & tech": "science-technology",
    "science and tech": "science-technology",
    "science & technology": "science-technology",
    "science and technology": "science-technology",
    "science-technology": "science-technology",
    "current affairs & ir": "international-relations-ca",
    "international relations": "international-relations-ca",
    "international relations & current affairs": "international-relations-ca",
    "ir": "international-relations-ca",
    "international-relations-ca": "international-relations-ca",
}

# Canonical subject_slug -> SahiTick questions.subject display label
CANONICAL_SUBJECT_DISPLAY: Dict[str, str] = {
    "indian-polity": "Polity",
    "indian-economy": "Economy",
    "environment-ecology": "Environment",
    "geography": "Geography",
    "history-art-culture": "History",
    "science-technology": "Science & Tech",
    "international-relations-ca": "Current Affairs & IR",
}


@lru_cache(maxsize=1)
def load_canonical_taxonomy() -> Tuple[Dict[str, dict], Dict[str, List[dict]]]:
    """Load and index all canonical GS-1 atomic micro-themes from JSON.

    Returns:
        (by_slug, by_subject_slug)
    """
    if not TAXONOMY_PATH.exists():
        raise FileNotFoundError(
            f"Canonical GS-1 taxonomy file not found: {TAXONOMY_PATH}"
        )

    raw = json.loads(TAXONOMY_PATH.read_text(encoding="utf-8"))
    subjects = raw.get("subjects")
    if not isinstance(subjects, list) or not subjects:
        raise ValueError(
            f"Invalid taxonomy JSON in {TAXONOMY_PATH}: missing 'subjects' list."
        )

    by_slug: Dict[str, dict] = {}
    by_subject_slug: Dict[str, List[dict]] = {}

    for subject in subjects:
        subject_slug = str(subject.get("slug", "")).strip()
        subject_name = str(subject.get("name", "")).strip()
        if not subject_slug:
            raise ValueError(f"Subject missing slug in {TAXONOMY_PATH}")

        subject_items: List[dict] = []
        for theme in subject.get("themes", []):
            theme_slug = str(theme.get("slug", "")).strip()
            theme_name = str(theme.get("name", "")).strip()
            for mt in theme.get("micro_themes", []):
                mt_slug = str(mt.get("slug", "")).strip()
                mt_name = str(mt.get("name", "")).strip()
                if not mt_slug:
                    raise ValueError(
                        f"Micro-theme missing slug under {subject_slug}/{theme_slug}"
                    )
                if mt_slug in by_slug:
                    raise ValueError(
                        f"Duplicate canonical micro-theme slug '{mt_slug}' in {TAXONOMY_PATH}"
                    )
                record = {
                    "slug": mt_slug,
                    "name": mt_name,
                    "priority_tier": str(mt.get("priority_tier", "medium")).strip(),
                    "theme_slug": theme_slug,
                    "theme_name": theme_name,
                    "subject_slug": subject_slug,
                    "subject_name": subject_name,
                    "subject_display": CANONICAL_SUBJECT_DISPLAY.get(
                        subject_slug, subject_name
                    ),
                }
                by_slug[mt_slug] = record
                subject_items.append(record)

        by_subject_slug[subject_slug] = subject_items

    return by_slug, by_subject_slug


def resolve_subject_slug(subject_label: Optional[str]) -> Optional[str]:
    if not subject_label:
        return None
    normalized = str(subject_label).strip().lower()
    return SUBJECT_SLUG_ALIASES.get(normalized)


def validate_micro_theme_slug(slug: Optional[str], context: str = "") -> dict:
    """Strictly validate a GS-1 micro_theme_slug against the 242 canonical slugs.

    Raises ValueError with close slug suggestions if missing or unrecognized.
    """
    by_slug, _ = load_canonical_taxonomy()
    prefix = f"[{context}] " if context else ""

    if not slug or not isinstance(slug, str) or not slug.strip():
        raise ValueError(
            f"{prefix}Missing required 'micro_theme_slug'. Every GS-1 question must map "
            f"strictly to one of the {len(by_slug)} canonical slugs in "
            f"data/seeds/gs1-full-taxonomy.json."
        )

    cleaned = slug.strip()
    record = by_slug.get(cleaned)
    if record is None:
        suggestions = difflib.get_close_matches(
            cleaned, list(by_slug.keys()), n=5, cutoff=0.45
        )
        hint = f" Closest valid slugs: {suggestions}" if suggestions else ""
        raise ValueError(
            f"{prefix}Unknown micro_theme_slug '{cleaned}'. Not in canonical "
            f"{len(by_slug)}-slug GS-1 taxonomy (data/seeds/gs1-full-taxonomy.json).{hint}"
        )

    return record


def format_slug_catalog_for_prompt(
    subject_filters: Optional[Sequence[str]] = None,
) -> str:
    """Render a compact, grouped catalog of canonical slugs for LLM prompts."""
    _, by_subject_slug = load_canonical_taxonomy()

    selected_subjects: List[str] = []
    if subject_filters:
        for raw_label in subject_filters:
            resolved = resolve_subject_slug(raw_label)
            if resolved and resolved in by_subject_slug and resolved not in selected_subjects:
                selected_subjects.append(resolved)

    if not selected_subjects:
        selected_subjects = list(by_subject_slug.keys())

    lines: List[str] = []
    for subject_slug in selected_subjects:
        items = by_subject_slug[subject_slug]
        if not items:
            continue
        subject_name = items[0]["subject_name"]
        lines.append(f"### {subject_name} ({subject_slug})")
        themes_grouped: Dict[str, List[str]] = {}
        for item in items:
            t_key = item["theme_name"]
            themes_grouped.setdefault(t_key, []).append(
                f"{item['slug']} ({item['name']})"
            )
        for theme_name, slug_entries in themes_grouped.items():
            lines.append(f"- {theme_name}: " + ", ".join(slug_entries))

    return "\n".join(lines)
