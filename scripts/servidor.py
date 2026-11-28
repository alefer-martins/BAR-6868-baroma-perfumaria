#!/usr/bin/env python3
"""Servidor local de desenvolvimento, com o cache do navegador desligado.

Assim, qualquer alteração em HTML, CSS, JS ou no catálogo aparece com um F5
normal, sem precisar de Ctrl+F5.

Uso (na raiz do projeto):
    python3 scripts/servidor.py          # http://localhost:5500/
    python3 scripts/servidor.py 8080     # outra porta
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


class SemCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


if __name__ == "__main__":
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 5500
    servidor = ThreadingHTTPServer(("0.0.0.0", porta), partial(SemCache, directory=str(RAIZ)))
    print(f"Catálogo Baroma em http://localhost:{porta}/  (Ctrl+C para parar)")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
