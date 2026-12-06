#!/usr/bin/env python3
"""Sincroniza o catálogo do site com a loja Baroma na Loja Integrada.

Lê as páginas de categoria públicas da loja, extrai nome, preço, foto,
disponibilidade e link de cada produto, e grava assets/js/produtos.js.

Uso (na raiz do projeto):
    python3 scripts/atualizar-catalogo.py

Só usa a biblioteca padrão do Python. Não precisa de chave de API.
"""
import hashlib
import html
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

BASE = "https://www.baromaperfumaria.com.br/"
SAIDA = Path(__file__).resolve().parent.parent / "assets" / "js" / "produtos.js"

# (slug da categoria, grupo no site, subgrupo). As folhas vêm primeiro para
# que cada produto herde o subgrupo mais específico; as categorias-mãe no
# final só pegam o que não está em nenhuma folha.
CATEGORIAS = [
    ("femininos", "inspirados", "Feminino"),
    ("masculinos", "inspirados", "Masculino"),
    ("arabes", "inspirados", "Árabes"),
    ("nicho", "inspirados", "Nicho"),
    ("perfumes-inspirados", "inspirados", None),
    ("femininos-24007763", "importados", "Feminino"),
    ("masculinos-24007762", "importados", "Masculino"),
    ("perfumes-importados", "importados", None),
    ("arabes-femininos", "arabes", "Feminino"),
    ("arabes-masculinos", "arabes", "Masculino"),
    ("perfumes-arabes", "arabes", None),
    ("victorias-secret", "victorias", None),
    ("aura-beauty", "aura", None),
    ("-gua-perfumada", "casa", "Água Perfumada"),
    ("casa", "casa", None),
]

SIGLAS = {"VIP", "CH", "YSL", "VS", "EDP", "EDT", "NYC", "II", "III", "XS", "DKNY", "CK", "L'EAU"}
MINUSCULAS = {"de", "da", "do", "das", "dos", "e", "en", "la", "le", "les", "di", "del", "of", "the", "by", "à", "au", "d'"}


def baixar(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (catalogo-baroma)"})
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")


def numero(txt):
    return float(txt.replace(".", "").replace(",", "."))


def titulo(txt):
    """'LA BOMBA CAROLINA HERRERA' -> 'La Bomba Carolina Herrera'."""
    txt = re.sub(r"\s+", " ", txt).strip()
    txt = re.sub(r"(\d+)\s*ML\b", r"\1 ml", txt, flags=re.I)
    saida = []
    for i, p in enumerate(txt.split(" ")):
        if p == "ml":
            saida.append(p)
        elif p.upper() in SIGLAS or any(c.isdigit() for c in p):
            saida.append(p.upper())  # 212, 9PM, VIP...
        elif i > 0 and p.lower() in MINUSCULAS:
            saida.append(p.lower())
        else:
            # capitaliza cada parte separada por hífen ou apóstrofo
            saida.append(re.sub(r"(^|[-'’])(\w)", lambda m: m.group(1) + m.group(2).upper(), p.lower()))
    return " ".join(saida)


def montar(prod):
    """Separa nome, marca/inspiração e código conforme o padrão de cada grupo."""
    bruto = prod["nome_loja"]
    g = prod["grupo"]
    m = re.match(r"^((?:AR)?\d+)\s+INSPIRA[ÇC][ÃA]O\s+(.+)$", bruto, flags=re.I)
    if g == "inspirados" and m:
        prod["codigo"] = m.group(1)
        prod["nome"] = titulo(m.group(2))
        prod["linha"] = "Inspiração"
    elif g == "inspirados" and bruto.upper().startswith("BIBLIOTECA OLFATIVA"):
        prod["nome"] = titulo(bruto[len("BIBLIOTECA OLFATIVA"):])
        prod["linha"] = "Biblioteca Olfativa"
        prod["sub"] = prod["sub"] or "Biblioteca Olfativa"
    elif " - " in bruto:
        nome, marca = bruto.rsplit(" - ", 1)
        prod["nome"] = titulo(nome)
        prod["linha"] = titulo(marca)
    else:
        prod["nome"] = titulo(bruto)
        prod["linha"] = ""
    if g == "victorias":
        prod["nome"] = re.sub(r"\s*Victoria'?s Secret\s*", " ", prod["nome"], flags=re.I).strip()
        prod["linha"] = "Victoria's Secret"
    if g == "aura":
        prod["nome"] = re.sub(r"\s*-?\s*Aura Beauty\s*$", "", prod["nome"], flags=re.I).strip()
        prod["linha"] = prod["linha"] or "Aura Beauty"
    if g == "casa" and not prod["sub"]:
        prod["sub"] = "Aromatizadores" if "AROMATIZADOR" in bruto.upper() else "Água Perfumada"
    if g == "casa":
        prod["nome"] = re.sub(r"^(Água Perfumada|Aromatizador Elétrico)\s+", "", prod["nome"]).replace("Starndard", "Standard")
        prod["linha"] = prod["sub"] if not prod["linha"] else prod["linha"]
    return prod


def extrair(item):
    pid = re.search(r'data-id="(\d+)"', item).group(1)
    url = re.search(r'href="([^"]+)" class="produto-sobrepor"', item).group(1)
    nome = html.unescape(re.search(r'class="nome-produto[^"]*">([^<]+)<', item).group(1)).strip()
    img = re.search(r'<img[^>]+src="([^"]+)"[^>]*class="imagem-principal"', item)
    img = img.group(1) if img else None
    if img and "sem-imagem" in img:
        img = None
    if img:
        img = img.replace("/300x300/", "/600x600/")
    promo = re.search(r'data-sell-price="([\d.]+)"', item)
    venda = re.search(r"preco-venda[^>]*>\s*R\$\s*([\d.,]+)", item)
    de = None
    if promo:
        preco = float(promo.group(1))
        if venda and numero(venda.group(1)) > preco:
            de = numero(venda.group(1))
    else:
        preco = numero(venda.group(1)) if venda else None
    return {
        "id": pid,
        "nome_loja": nome,
        "url": url,
        "img": img,
        "preco": preco,
        "de": de,
        "aPartir": "preco-a-partir" in item,
        "disponivel": "indisponivel" not in item.split('"', 1)[0],
    }


def nome_tamanho(txt):
    """'15ML' -> '15 ml'; outros nomes ficam como vieram."""
    m = re.fullmatch(r"\s*(\d+)\s*ML\s*", txt, flags=re.I)
    return f"{m.group(1)} ml" if m else txt.strip()


def extrair_variacoes(h):
    """Lê os tamanhos da página do produto na Loja Integrada.

    A página traz:
      - `var variacoes = [{<id do SKU filho>: [<id da variação>, ...]}, ...]`
      - links `.atributo-item` com o nome de cada variação ("15ML", "30ML"...)
      - um bloco `.acoes-produto` por SKU filho, com classe disponivel/indisponivel,
        o código (SKU-...) e o preço em `itemprop="price"`.
    Retorna a lista ordenada por tamanho: [{id, nome, sku, preco, de, disponivel}].
    """
    m = re.search(r"var variacoes = (\[.*?\]);", h)
    if not m:
        return []
    mapa = json.loads(re.sub(r"(\d+):", r'"\1":', m.group(1)))  # chaves numéricas JS -> JSON
    nomes = {vid: html.unescape(nome) for vid, nome in
             re.findall(r'data-variacao-id="(\d+)" data-variacao-nome="([^"]*)"', h)}
    saida = []
    for item in mapa:
        for filho, var_ids in item.items():
            bloco = re.search(
                r'<div class="acoes-produto hide (disponivel|indisponivel) SKU-([^"\s]+)" data-produto-id="'
                + filho + r'"(.*?)(?=<div class="acoes-produto |\Z)', h, flags=re.S)
            if not bloco:
                continue
            corpo = bloco.group(3)
            preco = re.search(r'itemprop="price" content="([\d.]+)"', corpo)
            venda = re.search(r"preco-venda[^>]*>\s*R\$\s*([\d.,]+)", corpo)
            preco = float(preco.group(1)) if preco else None
            de = numero(venda.group(1)) if venda and preco and numero(venda.group(1)) > preco else None
            saida.append({
                "id": filho,
                "nome": " / ".join(nome_tamanho(nomes.get(str(v), "?")) for v in var_ids),
                "sku": bloco.group(2),
                "preco": preco,
                "de": de,
                "disponivel": bloco.group(1) == "disponivel",
            })

    def ordem(v):
        n = re.match(r"(\d+)", v["nome"])
        return (0, int(n.group(1))) if n else (1, v["nome"])

    return sorted(saida, key=ordem)


def main():
    produtos = {}
    for slug, grupo, sub in CATEGORIAS:
        pagina = 1
        while True:
            try:
                h = baixar(f"{BASE}{slug}?pagina={pagina}")
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                # a loja apagou ou renomeou a categoria: segue com as outras
                print(f"  AVISO: categoria '{slug}' não existe mais na loja (404); revise CATEGORIAS.", file=sys.stderr)
                break
            itens = re.split(r'<div class="listagem-item ', h)[1:]
            for item in itens:
                p = extrair(item)
                if p["id"] not in produtos:
                    p.update(grupo=grupo, sub=sub)
                    produtos[p["id"]] = p
                elif sub and not produtos[p["id"]]["sub"] and produtos[p["id"]]["grupo"] == grupo:
                    produtos[p["id"]]["sub"] = sub
            print(f"  {slug} p.{pagina}: {len(itens)} itens", file=sys.stderr)
            if not itens or f"pagina={pagina + 1}" not in h:
                break
            pagina += 1

    lista = [montar(p) for p in produtos.values() if not re.match(r"^TESTE", p["nome_loja"], flags=re.I)]
    for p in lista:
        del p["nome_loja"]

    # Tamanhos: a listagem só mostra "a partir de"; preço e estoque de cada
    # tamanho estão na página do produto. Só abre a página de quem tem variação.
    com_var = [p for p in lista if p["aPartir"] and p["disponivel"]]
    print(f"  lendo tamanhos de {len(com_var)} produtos com variação...", file=sys.stderr)
    falhas = 0
    for i, p in enumerate(com_var, 1):
        try:
            p["variacoes"] = extrair_variacoes(baixar(p["url"]))
        except Exception as e:  # uma página com problema não derruba a atualização inteira
            falhas += 1
            print(f"  AVISO: não consegui ler os tamanhos de {p['url']}: {e}", file=sys.stderr)
            continue
        disponiveis = [v["preco"] for v in p["variacoes"] if v["disponivel"] and v["preco"] is not None]
        if disponiveis:
            # "a partir de" passa a considerar só os tamanhos que dá para comprar
            p["preco"] = min(disponiveis)
            p["aPartir"] = len(set(disponiveis)) > 1
        if i % 15 == 0:
            print(f"    {i}/{len(com_var)}", file=sys.stderr)
        time.sleep(0.2)  # educação com o servidor da loja
    if falhas:
        print(f"  {falhas} produto(s) ficaram sem tamanhos (mostram só o 'a partir de').", file=sys.stderr)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    corpo = json.dumps(lista, ensure_ascii=False, separators=(",", ":"))
    SAIDA.write_text(
        f"// Gerado por scripts/atualizar-catalogo.py em {date.today().isoformat()}. Não editar à mão.\n"
        f"window.BAROMA_ATUALIZADO = \"{date.today().isoformat()}\";\n"
        f"window.BAROMA_PRODUTOS = {corpo};\n",
        encoding="utf-8",
    )
    carimbar_versao(corpo)
    disp = sum(p["disponivel"] for p in lista)
    print(f"{len(lista)} produtos ({disp} disponíveis) -> {SAIDA}", file=sys.stderr)


def carimbar_versao(corpo):
    """Troca o ?v= do produtos.js no index.html por um hash do conteúdo.

    Sem isso o navegador do visitante pode continuar usando a cópia antiga
    em cache e mostrar produto que já saiu da loja.
    """
    versao = hashlib.sha1(corpo.encode("utf-8")).hexdigest()[:10]
    index = SAIDA.parent.parent.parent / "index.html"
    html_atual = index.read_text(encoding="utf-8")
    novo, n = re.subn(r'assets/js/produtos\.js(\?v=[\w-]*)?"', f'assets/js/produtos.js?v={versao}"', html_atual)
    if n != 1:
        print("  AVISO: não achei o <script> do produtos.js no index.html; versão não carimbada.", file=sys.stderr)
        return
    if novo != html_atual:
        index.write_text(novo, encoding="utf-8")
    print(f"  index.html -> produtos.js?v={versao}", file=sys.stderr)


if __name__ == "__main__":
    main()
