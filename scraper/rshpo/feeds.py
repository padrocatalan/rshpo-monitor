"""Generació de canals Atom (RSS) a partir dels esdeveniments."""

from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timezone
from xml.sax.saxutils import escape


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "sense-nom"


def _ts(value: str | None) -> str:
    if not value:
        return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if len(value) == 10:
        return value + "T00:00:00Z"
    return value


def atom(title: str, feed_id: str, site_url: str, self_url: str, events: list[dict]) -> str:
    updated = _ts(max((e.get("detectat") or "" for e in events), default=None) or None)
    out = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ca">',
        f"<title>{escape(title)}</title>",
        f"<id>{escape(feed_id)}</id>",
        f'<link rel="alternate" href="{escape(site_url)}"/>',
        f'<link rel="self" href="{escape(self_url)}"/>',
        f"<updated>{updated}</updated>",
        "<author><name>Pisos de Protecció Oficial (eina ciutadana no oficial)</name></author>",
    ]
    for e in events[:100]:
        cats = "".join(
            f'<category term="{escape(c)}"/>' for c in (e.get("municipi"), e.get("regim"), e.get("tipus")) if c
        )
        out.append(
            "<entry>"
            f"<title>{escape(e['titol'])}</title>"
            f"<id>urn:rshpo:{escape(e['id'])}</id>"
            f'<link href="{escape(e.get("url") or site_url)}"/>'
            f"<updated>{_ts(e.get('detectat'))}</updated>"
            f"<published>{_ts(e.get('data') or e.get('detectat'))}</published>"
            f"{cats}"
            f"<summary>{escape(e.get('text') or e['titol'])}</summary>"
            "</entry>"
        )
    out.append("</feed>")
    return "\n".join(out) + "\n"
