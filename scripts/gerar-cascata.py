#!/usr/bin/env python3
"""Gera o desenho da cascata de luzes do hero (decoração de Natal).

Imprime as 3 variáveis CSS (--cascata-fio, --cascata-luz-a, --cascata-luz-b)
que ficam no bloco /* NATAL */ do assets/css/style.css. Para mudar o desenho
(comprimento dos fios, cor das lâmpadas), edite aqui, rode e cole a saída no
lugar das 3 linhas atuais:

    python3 scripts/gerar-cascata.py
"""
from urllib.parse import quote
W, H = 120, 66
def fio_y(x):  # fio: M0 4 Q30 10 60 4 T120 4 (dois arcos quadráticos)
    t = (x % 60) / 60
    return (1-t)**2*4 + 2*(1-t)*t*10 + t**2*4
fios = [(10, 34), (30, 50), (50, 24), (70, 44), (90, 54), (110, 30)]  # (x, comprimento)
base, a, b = [], [], []
base.append("<path d='M0 4Q30 10 60 4T120 4' fill='none' stroke='#c9a227' stroke-width='1'/>")
for i, (x, comp) in enumerate(fios):
    y0 = fio_y(x)
    base.append(f"<path d='M{x} {y0:.1f}v{comp}' stroke='#c9a227' stroke-opacity='.55' stroke-width='.7'/>")
    k, y = 0, y0 + 7
    while y <= y0 + comp:
        lamp = f"<circle cx='{x}' cy='{y:.1f}' r='4.2' fill='#ffc94a' fill-opacity='.28'/><circle cx='{x}' cy='{y:.1f}' r='1.9' fill='#ffd970'/><circle cx='{x}' cy='{y:.1f}' r='.8' fill='#fff8e1'/>"
        ((a if (k + i) % 2 == 0 else b)).append(lamp)
        k += 1; y += 11
def uri(partes):
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}'>" + ''.join(partes) + "</svg>"
    return 'url("data:image/svg+xml,' + quote(svg, safe="/:=' .-") + '")'
print('  --cascata-fio: ' + uri(base) + ';')
print('  --cascata-luz-a: ' + uri(a) + ';')
print('  --cascata-luz-b: ' + uri(b) + ';')
