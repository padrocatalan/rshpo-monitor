"""Genera web/qr.svg (codi QR de l'adreça pública) per al cartell imprimible.

Ús: pip install qrcode && python tools/qr.py https://www.paca.cat/projectes/hpo
"""
import sys
from pathlib import Path

import qrcode
import qrcode.image.svg

url = sys.argv[1] if len(sys.argv) > 1 else "https://padrocatalan.github.io/rshpo-monitor/"
img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=2,
                  error_correction=qrcode.constants.ERROR_CORRECT_M)
out = Path(__file__).resolve().parent.parent / "web" / "qr.svg"
img.save(str(out))
(out.parent / "qr.txt").write_text(url + "\n", "utf-8")
print(out, url)
