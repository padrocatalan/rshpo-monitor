"""Enviament d'avisos a un canal de Telegram.

Cal definir TELEGRAM_BOT_TOKEN i TELEGRAM_CHAT_ID (p. ex. '@rshpo_avisos')
com a secrets del repositori. Si no hi són, no s'envia res.
"""

from __future__ import annotations

import html
import json
import os
import time
import urllib.request

from .feeds import slug

EMOJI = {
    "anunci_nou": "📢",
    "procediment_nou": "🏠",
    "document_nou": "📄",
    "procediment_tancat": "✅",
    "gencat_noticia": "📰",
    "gencat_pagina": "ℹ️",
}


def format_message(e: dict) -> str:
    tags = []
    if e.get("municipi"):
        tags.append("#" + slug(e["municipi"]).replace("-", "_"))
    if e.get("regim"):
        tags.append("#" + slug(e["regim"]).replace("-", "_"))
    lines = [f"{EMOJI.get(e['tipus'], '🔔')} <b>{html.escape(e.get('etiqueta', ''))}</b>", html.escape(e["titol"])]
    if e.get("text") and e["text"] != e["titol"]:
        lines.append(html.escape(e["text"][:600]))
    if e.get("url"):
        lines.append(f'<a href="{html.escape(e["url"])}">Font oficial</a>')
    if tags:
        lines.append(" ".join(tags))
    return "\n".join(lines)


def send(events: list[dict], limit: int = 20) -> int:
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat = os.environ.get("TELEGRAM_CHAT_ID")
    if not token or not chat:
        return 0
    sent = 0
    for e in events[:limit]:
        body = json.dumps(
            {
                "chat_id": chat,
                "text": format_message(e),
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            }
        ).encode()
        req = urllib.request.Request(
            f"https://api.telegram.org/bot{token}/sendMessage",
            data=body,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=20):
                sent += 1
        except Exception as err:  # noqa: BLE001 - un avís fallit no ha d'aturar el rastreig
            print(f"Telegram: error enviant {e['id']}: {err}")
        time.sleep(1.1)
    return sent
