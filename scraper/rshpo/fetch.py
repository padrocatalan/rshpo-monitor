"""Descàrrega respectuosa de pàgines de www.registresolicitants.cat.

- Una sola connexió, amb una pausa entre peticions (per defecte 1,5 s).
- User-Agent que s'identifica com a bot de monitoratge no oficial.
- La web declara ISO-8859-1, però hi ha caràcters de Windows-1252
  (cometes tipogràfiques), així que descodifiquem amb cp1252.
"""

from __future__ import annotations

import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://www.registresolicitants.cat"
USER_AGENT = "rshpo-monitor/0.1 (monitor no oficial; consulta cada poques hores)"

_SAFE = ":/?&=%#+,;@!$'()*~-._"

# El servidor del Registre només negocia xifrats TLS 1.2 amb intercanvi de
# claus RSA, que OpenSSL 3 ja no ofereix per defecte. Els afegim només per a
# aquest domini, mantenint la verificació del certificat i TLS 1.2 com a mínim.
_LEGACY_HOSTS = ("www.registresolicitants.cat", "registresolicitants.cat")
_legacy_ctx = ssl.create_default_context()
_legacy_ctx.minimum_version = ssl.TLSVersion.TLSv1_2
_legacy_ctx.set_ciphers("DEFAULT:AES256-GCM-SHA384:AES128-GCM-SHA256:AES256-SHA256:AES128-SHA256:AES256-SHA:AES128-SHA")


def absolute(url: str, base: str = BASE + "/registre/") -> str:
    """Converteix un enllaç relatiu en absolut i n'escapa els espais."""
    full = urllib.parse.urljoin(base, url.strip())
    return urllib.parse.quote(full, safe=_SAFE)


class Fetcher:
    def __init__(self, delay: float = 1.5, timeout: float = 30.0, retries: int = 3):
        self.delay = delay
        self.timeout = timeout
        self.retries = retries
        self._last = 0.0
        self.requests = 0

    def get(self, url: str) -> str:
        raw, charset = self._get(url)
        if charset in ("iso-8859-1", "latin-1", "latin1"):
            charset = "cp1252"
        return raw.decode(charset, errors="replace")

    def get_bytes(self, url: str) -> bytes:
        return self._get(url)[0]

    def _get(self, url: str) -> tuple[bytes, str]:
        url = absolute(url)
        err: Exception | None = None
        for attempt in range(self.retries):
            wait = self.delay - (time.monotonic() - self._last)
            if wait > 0:
                time.sleep(wait)
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            host = urllib.parse.urlsplit(url).hostname or ""
            ctx = _legacy_ctx if host in _LEGACY_HOSTS else None
            try:
                with urllib.request.urlopen(req, timeout=self.timeout, context=ctx) as resp:
                    raw = resp.read()
                    charset = (resp.headers.get_content_charset() or "cp1252").lower()
                self._last = time.monotonic()
                self.requests += 1
                return raw, charset
            except urllib.error.HTTPError as e:
                if e.code < 500:
                    raise RuntimeError(f"{url}: HTTP {e.code}") from e
                self._last = time.monotonic()
                err = e
                time.sleep(2 ** attempt * 3)
            except (urllib.error.URLError, TimeoutError) as e:
                self._last = time.monotonic()
                err = e
                time.sleep(2 ** attempt * 3)
        raise RuntimeError(f"No s'ha pogut descarregar {url}: {err}")
