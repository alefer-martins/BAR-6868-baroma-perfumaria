/* Baroma Perfumaria · Catálogo
   Lê window.BAROMA_PRODUTOS (gerado por scripts/atualizar-catalogo.py).

   Duas telas no mesmo index.html, trocadas pelo endereço:
     #/              home: uma seção com carrossel por categoria
     #/inspirados    página da categoria: grade completa com filtros
   Sem dependências. */
(function () {
  'use strict';

  var WHATS = '5542998316868';

  /* Categorias: a ordem aqui é a ordem das seções na home e dos botões na página.
     `titulo` aceita <strong> para o destaque em preto (ritmo do slogan). */
  var GRUPOS = [
    { id: 'inspirados', nome: 'Inspirados', titulo: 'Perfumes <strong>Inspirados</strong>',
      desc: 'Releituras dos perfumes mais famosos do mundo. Cada uma com seu número para você encontrar fácil.' },
    { id: 'importados', nome: 'Importados', titulo: 'Importados <strong>Originais</strong>',
      desc: 'As grandes maisons da perfumaria mundial.' },
    { id: 'arabes', nome: 'Árabes', titulo: 'Árabes <strong>Originais</strong>',
      desc: 'Lattafa, Armaf, Al Wataniah e outras casas do Oriente.' },
    { id: 'victorias', nome: "Victoria's Secret", titulo: "Victoria's <strong>Secret</strong>",
      desc: 'Body splashes e hidratantes da marca.' },
    { id: 'aura', nome: 'Aura Beauty', titulo: 'Aura <strong>Beauty</strong>',
      desc: 'Cuidados para a pele e o corpo.' },
    { id: 'casa', nome: 'Casa', titulo: 'Linha <strong>Casa</strong>',
      desc: 'Águas perfumadas e aromatizadores para deixar o ambiente com a sua cara.' }
  ];
  var ORDEM_SUB = ['Feminino', 'Masculino', 'Árabes', 'Nicho', 'Biblioteca Olfativa', 'Água Perfumada', 'Aromatizadores'];
  var ITENS_CARROSSEL = 12;   // quantos produtos cada carrossel da home mostra
  var TEMPO_CARROSSEL = 3500; // ms entre cada passo automático

  var produtos = (window.BAROMA_PRODUTOS || []).map(function (p, i) {
    p.pos = i;
    p.busca = normalizar([p.nome, p.linha, p.codigo, p.sub].join(' '));
    return p;
  });

  var estado = { grupo: null, sub: null, busca: '', ordem: 'relevancia', esgotados: false };

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    telas: document.querySelectorAll('[data-tela]'), categorias: $('categorias'),
    grade: $('grade'), vazio: $('vazio'), contagem: $('contagem'),
    titulo: $('titulo-catalogo'), desc: $('desc-catalogo'), sobretitulo: $('sobretitulo-catalogo'),
    grupos: $('filtro-grupo'), subs: $('filtro-sub'), busca: $('busca'), ordem: $('ordem'),
    esgotados: $('mostrar-indisponiveis'), modal: $('modal'), modalCorpo: $('modal-corpo'),
    abrirSelecao: $('abrir-selecao'), selecaoQtd: $('selecao-qtd'), aviso: $('aviso'),
    gaveta: $('gaveta'), gavetaLista: $('gaveta-lista'), gavetaVazio: $('gaveta-vazio'),
    gavetaRodape: $('gaveta-rodape'), gavetaTotal: $('gaveta-total'), gavetaNota: $('gaveta-nota'),
    enviarSelecao: $('enviar-selecao')
  };

  /* ---------- utilitários ---------- */
  function normalizar(t) {
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  /* Só devolve grupos com algum produto disponível: um grupo que a loja esvaziou
     some do menu, da home e da rota, e volta sozinho quando a loja recadastrar. */
  function grupo(id) {
    for (var i = 0; i < GRUPOS.length; i++) {
      if (GRUPOS[i].id === id) return doGrupo(id, false).length ? GRUPOS[i] : null;
    }
    return null;
  }
  function moeda(v) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function semTags(html) { return html.replace(/<[^>]+>/g, ''); }
  function doGrupo(id, comEsgotados) {
    return produtos.filter(function (p) { return p.grupo === id && (comEsgotados || p.disponivel); });
  }
  function menorPreco(lista) {
    var v = lista.map(function (p) { return p.preco; }).filter(function (x) { return x != null; });
    return v.length ? Math.min.apply(null, v) : null;
  }
  function rotulo(p) {
    if (p.grupo === 'inspirados' && p.codigo) return 'Inspiração nº ' + p.codigo;
    return p.linha || (grupo(p.grupo) || {}).nome || '';
  }
  function linkWhats(p, o) {
    // `o` (opcional) é a oferta no tamanho escolhido no popup
    var disponivel = o ? o.disponivel : p.disponivel;
    var nome = (p.codigo ? 'Nº ' + p.codigo + ' ' : '') + p.nome + (p.linha && !p.codigo ? ' (' + p.linha + ')' : '') +
      (o && o.tam ? ', frasco de ' + o.tam : '');
    var msg = disponivel
      ? 'Olá! Vi no catálogo e tenho interesse no ' + nome + '. Pode me ajudar?'
      : 'Olá! Vi no catálogo o ' + nome + ', que está esgotado. Vai chegar de novo?';
    return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(msg);
  }
  function precoHTML(p) {
    if (!p.disponivel || p.preco == null) return '<small>&nbsp;</small>Consulte disponibilidade';
    return '<small>' + (p.aPartir ? 'A partir de' : '&nbsp;') + '</small>' +
      (p.de ? '<s>' + moeda(p.de) + '</s>' : '') + moeda(p.preco);
  }
  var ICONE_WHATS = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.6.7.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.3.2-1.5l-.4-.3z"/></svg>';
  var SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function fotoHTML(p, noCard) {
    var selo = !p.disponivel ? '<span class="selo selo--esgotado">Esgotado</span>'
      : p.de ? '<span class="selo">Oferta</span>' : '';
    // Na loja todos os inspirados usam a mesma foto; no card, o número diz mais.
    if (noCard && p.codigo) {
      return selo + '<span class="card__numero"><small>Inspiração</small><b>Nº ' + esc(p.codigo) + '</b><i>' +
        esc(p.sub || 'Baroma') + '</i></span>';
    }
    // Sem foto na loja: bloco tipográfico com marca e nome, em vez de um placeholder
    if (noCard && !p.img) {
      return selo + '<span class="card__numero card__numero--nome"><small>' + esc(p.linha || 'Baroma') + '</small><b>' +
        esc(p.nome) + '</b></span>';
    }
    var img = p.img
      ? '<img ' + fontesFoto(p.img, noCard ? TAM_CARD : TAM_POPUP) + ' alt="' + esc(p.nome) + '" loading="lazy" decoding="async">'
      : '<span class="card__sem-foto"><img src="branding/favicon.png" alt=""></span>';
    return selo + img;
  }

  /* Fotos responsivas: a loja (Loja Integrada) serve a mesma foto em 300x300 (~10 KB)
     e 600x600 (~34 KB). Com srcset + sizes, o navegador baixa a menor que fica nítida
     na tela: no celular, quase sempre a de 300. O script grava as URLs em 600x600.
     TAM_CARD segue as colunas de .grade e .carrossel__trilho (2 / 3 / 4 por linha);
     TAM_POPUP segue a foto do popup (tela cheia no celular, metade de 920px no desktop). */
  var TAM_CARD = '(min-width: 1000px) 290px, (min-width: 600px) 33vw, 50vw';
  var TAM_POPUP = '(min-width: 760px) 460px, calc(100vw - 32px)';
  function foto300(url) { return url.replace('/600x600/', '/300x300/'); }
  function fontesFoto(url, sizes) {
    if (url.indexOf('/600x600/') === -1) return 'src="' + esc(url) + '"';
    return 'src="' + esc(url) + '" srcset="' + esc(foto300(url)) + ' 300w, ' + esc(url) + ' 600w" sizes="' + sizes + '"';
  }

  /* Card do produto. `compacto` (carrossel da home) esconde os botões:
     a compra fica no modal, para a home não ficar carregada. */
  function cardHTML(p, compacto) {
    return '<li class="card' + (p.disponivel ? '' : ' card--esgotado') + (naSelecao(p.id) ? ' card--na-selecao' : '') +
      '" data-id="' + p.id + '">' +
      '<button class="card__foto" data-abrir="' + p.id + '" aria-label="Ver detalhes de ' + esc(p.nome) + '">' + fotoHTML(p, true) +
        '<span class="card__marcado" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>Na seleção</span>' +
      '</button>' +
      '<div class="card__info">' +
        '<span class="card__linha">' + esc(rotulo(p)) + '</span>' +
        '<h3 class="card__titulo"><button class="card__nome" data-abrir="' + p.id + '">' + esc(p.nome) + '</button></h3>' +
        '<p class="card__preco">' + precoHTML(p) + '</p>' +
        (compacto ? '' :
        '<div class="card__acoes">' +
          '<a class="botao botao--cheio"' + (p.disponivel ? ' data-neve' : '') + ' href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.disponivel ? 'Comprar' : 'Ver no site') + '</a>' +
          '<a class="botao botao--contorno botao-whats" href="' + linkWhats(p) + '" target="_blank" rel="noopener" aria-label="Perguntar pelo WhatsApp sobre ' + esc(p.nome) + '">' + ICONE_WHATS + '</a>' +
        '</div>') +
      '</div>' +
    '</li>';
  }

  /* =====================================================================
     HOME: uma seção por categoria, cada uma com carrossel
     ===================================================================== */
  function desenharHome() {
    var n = 0;
    el.categorias.innerHTML = GRUPOS.map(function (g) {
      var lista = doGrupo(g.id, false);
      if (!lista.length) return '';
      n++;
      // Com foto primeiro (exceto inspirados, que usam o número), na ordem da loja
      var destaque = lista.slice().sort(function (a, b) {
        return ((b.img || b.codigo ? 1 : 0) - (a.img || a.codigo ? 1 : 0)) || (a.pos - b.pos);
      }).slice(0, ITENS_CARROSSEL);
      var min = menorPreco(lista);
      var info = lista.length + (lista.length === 1 ? ' opção' : ' opções') + (min ? ' · a partir de ' + moeda(min) : '');
      return '<section class="secao-cat" aria-labelledby="cat-' + g.id + '">' +
        '<div class="container secao-cat__cabeca">' +
          '<div>' +
            '<p class="sobretitulo">' + String(n).padStart(2, '0') + ' · ' + info + '</p>' +
            '<h2 id="cat-' + g.id + '"><a href="#/' + g.id + '">' + g.titulo + '</a></h2>' +
            '<p class="secao-cat__desc">' + esc(g.desc) + '</p>' +
          '</div>' +
          '<div class="secao-cat__acoes">' +
            '<button class="botao-icone" data-mover="-1" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
            '<button class="botao-icone" data-mover="1" aria-label="Próximo">' + SETA + '</button>' +
            '<a class="botao botao--cheio" href="#/' + g.id + '">Ver todos</a>' +
          '</div>' +
        '</div>' +
        '<div class="container carrossel">' +
          '<ul class="carrossel__trilho">' +
            destaque.map(function (p) { return cardHTML(p, true); }).join('') +
            '<li class="card card--ver-todos"><a href="#/' + g.id + '">' +
              '<span>Ver todos</span><b>' + lista.length + '</b><i>' + esc(semTags(g.titulo)) + '</i>' + SETA +
            '</a></li>' +
          '</ul>' +
        '</div>' +
      '</section>';
    }).join('');
    iniciarCarrosseis();
  }

  /* Carrossel: rolagem nativa com scroll-snap (arrasta no celular) +
     setas + avanço automático que pausa quando a pessoa interage. */
  var carrosseis = [];
  function iniciarCarrosseis() {
    var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.categorias.querySelectorAll('.secao-cat').forEach(function (secao, i) {
      var trilho = secao.querySelector('.carrossel__trilho');
      var c = { trilho: trilho, pausado: false, visivel: false };
      carrosseis.push(c);

      secao.querySelectorAll('[data-mover]').forEach(function (b) {
        b.addEventListener('click', function () { mover(c, +b.dataset.mover); });
      });
      // pausa enquanto a pessoa está com o mouse, o dedo ou o foco no carrossel
      ['mouseenter', 'touchstart', 'focusin'].forEach(function (ev) {
        trilho.addEventListener(ev, function () { c.pausado = true; }, { passive: true });
      });
      ['mouseleave', 'focusout'].forEach(function (ev) {
        trilho.addEventListener(ev, function () { c.pausado = false; });
      });
      trilho.addEventListener('touchend', function () { setTimeout(function () { c.pausado = false; }, 4000); }, { passive: true });

      if (calmo) return;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { c.visivel = e[0].isIntersecting; }, { threshold: .4 }).observe(trilho);
      } else c.visivel = true;
      // começa defasado para os carrosséis não andarem todos juntos
      setTimeout(function () {
        setInterval(function () {
          if (c.visivel && !c.pausado && !document.hidden && telaAtual === 'home') mover(c, 1, true);
        }, TEMPO_CARROSSEL);
      }, i * 600);
    });
  }
  function mover(c, dir, auto) {
    var t = c.trilho, item = t.querySelector('.card');
    if (!item) return;
    var passo = item.getBoundingClientRect().width + (parseFloat(getComputedStyle(t).columnGap) || 0);
    var fim = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
    if (dir > 0 && fim) t.scrollTo({ left: 0, behavior: 'smooth' });       // volta ao começo
    else if (dir < 0 && t.scrollLeft <= 4 && !auto) t.scrollTo({ left: t.scrollWidth, behavior: 'smooth' });
    else t.scrollBy({ left: dir * passo, behavior: 'smooth' });
  }

  /* =====================================================================
     PÁGINA DA CATEGORIA: grade completa com filtros
     ===================================================================== */
  function visiveis(ignorarSub) {
    var q = normalizar(estado.busca).trim().split(/\s+/).filter(Boolean);
    return produtos.filter(function (p) {
      if (p.grupo !== estado.grupo) return false;
      if (!estado.esgotados && !p.disponivel) return false;
      if (!ignorarSub && estado.sub && p.sub !== estado.sub) return false;
      for (var i = 0; i < q.length; i++) if (p.busca.indexOf(q[i]) === -1) return false;
      return true;
    });
  }

  function desenharGrupos() {
    el.grupos.innerHTML = GRUPOS.map(function (g) {
      var n = doGrupo(g.id, estado.esgotados).length;
      if (!n) return '';
      var atual = estado.grupo === g.id;
      return '<a class="filtro" href="#/' + g.id + '"' + (atual ? ' aria-current="page"' : '') + '>' +
        esc(g.nome) + '<small>' + n + '</small></a>';
    }).join('');
  }

  function desenharSubs() {
    var contagem = {};
    visiveis(true).forEach(function (p) { if (p.sub) contagem[p.sub] = (contagem[p.sub] || 0) + 1; });
    var subs = Object.keys(contagem).sort(function (a, b) { return ORDEM_SUB.indexOf(a) - ORDEM_SUB.indexOf(b); });
    if (subs.length < 2) { el.subs.hidden = true; estado.sub = null; return; }
    el.subs.hidden = false;
    el.subs.innerHTML = '<button class="filtro" data-sub="" aria-pressed="' + !estado.sub + '">Todos</button>' +
      subs.map(function (s) {
        return '<button class="filtro" data-sub="' + esc(s) + '" aria-pressed="' + (estado.sub === s) + '">' +
          esc(s) + '<small>' + contagem[s] + '</small></button>';
      }).join('');
  }

  function ordenar(lista) {
    var semPreco = function (p) { return p.preco == null ? Infinity : p.preco; };
    var fn = {
      relevancia: function (a, b) { return (b.disponivel - a.disponivel) || (a.pos - b.pos); },
      menor: function (a, b) { return semPreco(a) - semPreco(b); },
      maior: function (a, b) { return (b.preco || 0) - (a.preco || 0); },
      az: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }
    }[estado.ordem];
    return lista.slice().sort(fn);
  }

  function desenharGrade() {
    var lista = ordenar(visiveis(false));
    el.contagem.textContent = (lista.length === 1 ? '1 fragrância' : lista.length + ' fragrâncias') +
      (estado.sub ? ' em ' + estado.sub : '');
    el.vazio.hidden = lista.length > 0;
    el.grade.innerHTML = lista.map(function (p) { return cardHTML(p, false); }).join('');
  }

  function atualizarCategoria() { desenharGrupos(); desenharSubs(); desenharGrade(); }

  function abrirCategoria(id) {
    var g = grupo(id);
    estado.grupo = id; estado.sub = null; estado.busca = ''; el.busca.value = '';
    el.titulo.innerHTML = g.titulo;
    el.desc.textContent = g.desc;
    var min = menorPreco(doGrupo(id, false));
    el.sobretitulo.textContent = 'Catálogo' + (min ? ' · a partir de ' + moeda(min) : '');
    document.title = semTags(g.titulo) + ' · Baroma Perfumaria';
    atualizarCategoria();
  }

  /* =====================================================================
     ROTAS: #/ (home) e #/<categoria>
     ===================================================================== */
  var telaAtual = null;
  function mostrar(tela) {
    telaAtual = tela;
    el.telas.forEach(function (t) { t.hidden = t.dataset.tela !== tela; });
  }
  function rotear() {
    var h = location.hash;
    var m = h.match(/^#\/([\w-]*)/);
    if (m && grupo(m[1])) {
      abrirCategoria(m[1]); mostrar('categoria'); window.scrollTo(0, 0);
    } else if (m || !h || h === '#inicio' || !telaAtual) {
      // #/ ou endereço vazio: home. Âncoras comuns (#contato, #categorias) mantêm a tela atual.
      document.title = 'Baroma Perfumaria · Catálogo';
      var vindoDeCategoria = telaAtual === 'categoria';
      mostrar('home');
      if (m || vindoDeCategoria) window.scrollTo(0, 0);
    }
  }
  window.addEventListener('hashchange', rotear);

  /* ---------- tamanhos (variações) ---------- */
  /* p.variacoes vem do script: [{id, nome: "15 ml", sku, preco, de, disponivel}] */
  function variacao(p, vid) {
    return (p.variacoes || []).find(function (v) { return v.id === vid; }) || null;
  }
  function tamanhoPadrao(p) {
    // o menor tamanho disponível; se nenhum estiver disponível, o primeiro
    var vs = p.variacoes || [];
    var disp = vs.filter(function (v) { return v.disponivel; });
    return (disp[0] || vs[0] || {}).id || null;
  }
  // preço, disponibilidade e link de um produto num tamanho (ou do produto, se não tiver tamanhos)
  function oferta(p, vid) {
    var v = variacao(p, vid);
    if (!v) return { preco: p.preco, de: p.de, disponivel: p.disponivel, aPartir: p.aPartir, url: p.url, tam: null };
    return { preco: v.preco, de: v.de, disponivel: v.disponivel, aPartir: false,
      url: p.url + (p.url.indexOf('?') === -1 ? '?' : '&') + 'sku=' + encodeURIComponent(v.sku), tam: v.nome };
  }

  /* ---------- modal ---------- */
  var modalAtual = null; // { p, vid }

  function abrir(id, vid) {
    var p = produtoPorId(id);
    if (!p) return;
    modalAtual = { p: p, vid: vid || tamanhoPadrao(p) };
    var temTamanhos = (p.variacoes || []).length > 1;
    var nota = p.grupo === 'inspirados'
      ? 'Fragrância inspirada em ' + esc(p.nome) + '.' + (temTamanhos ? ' Escolha o tamanho do frasco.' : '')
      : p.grupo === 'casa'
        ? 'Para perfumar ambientes, roupas de cama e tecidos.'
        : 'Produto original. Confira detalhes e formas de pagamento no site.';
    el.modalCorpo.innerHTML =
      '<div class="modal__foto">' + fotoHTML(p).replace(' loading="lazy"', '') + '</div>' +
      '<div class="modal__info">' +
        '<span class="sobretitulo">' + esc(rotulo(p)) + (p.sub && p.sub !== p.linha ? ' · ' + esc(p.sub) : '') + '</span>' +
        '<h2 id="modal-nome">' + esc(p.nome) + '</h2>' +
        '<p class="modal__nota">' + nota + '</p>' +
        (temTamanhos ? '<div class="tamanhos" role="radiogroup" aria-label="Tamanho do frasco" id="modal-tamanhos"></div>' : '') +
        '<p class="modal__preco" id="modal-preco"></p>' +
        '<div class="modal__acoes" id="modal-acoes"></div>' +
      '</div>';
    atualizarModal();
    if (el.modal.showModal) el.modal.showModal(); else window.open(p.url, '_blank');
  }

  // redesenha o que depende do tamanho escolhido: botões de tamanho, preço e ações
  function atualizarModal() {
    if (!modalAtual) return;
    var p = modalAtual.p, vid = modalAtual.vid, o = oferta(p, vid);
    var tams = $('modal-tamanhos');
    if (tams) {
      tams.innerHTML = p.variacoes.map(function (v) {
        var sel = v.id === vid;
        return '<button class="tamanho' + (sel ? ' tamanho--ativo' : '') + '" role="radio" aria-checked="' + sel + '"' +
          ' data-tam="' + v.id + '"' + (v.disponivel ? '' : ' disabled') + '>' +
          '<b>' + esc(v.nome) + '</b><span>' + (v.disponivel ? (v.preco != null ? moeda(v.preco) : 'consultar') : 'esgotado') + '</span>' +
        '</button>';
      }).join('');
    }
    $('modal-preco').innerHTML = precoOfertaHTML(o);
    $('modal-acoes').innerHTML =
      botaoSelecaoHTML(p, vid) +
      '<div class="modal__acoes-linha">' +
        '<a class="botao botao--contorno"' + (o.disponivel ? ' data-neve' : '') + ' href="' + esc(o.url) + '" target="_blank" rel="noopener">' + (o.disponivel ? 'Comprar no site' : 'Ver no site') + '</a>' +
        '<a class="botao botao--contorno botao-whats" href="' + linkWhats(p, o) + '" target="_blank" rel="noopener" aria-label="' + (o.disponivel ? 'Tirar dúvida' : 'Avise-me') + ' pelo WhatsApp" title="' + (o.disponivel ? 'Tirar dúvida' : 'Avise-me') + ' pelo WhatsApp">' + ICONE_WHATS + '</a>' +
      '</div>' +
      '<p class="modal__dica">Junte vários perfumes na sua seleção e envie tudo de uma vez para o nosso vendedor pelo WhatsApp.</p>';
  }

  function precoOfertaHTML(o) {
    if (!o.disponivel || o.preco == null) return '<small>' + (o.tam ? esc(o.tam) : '&nbsp;') + '</small>Consulte disponibilidade';
    return '<small>' + (o.tam ? 'Frasco de ' + esc(o.tam) : o.aPartir ? 'A partir de' : '&nbsp;') + '</small>' +
      (o.de ? '<s>' + moeda(o.de) + '</s>' : '') + moeda(o.preco);
  }

  function botaoSelecaoHTML(p, vid) {
    var tam = variacao(p, vid);
    var sufixo = tam && (p.variacoes || []).length > 1 ? ' · ' + esc(tam.nome) : '';
    return naSelecao(p.id, vid)
      ? '<button class="botao botao--contorno botao--selecionado" data-selecionar="' + p.id + '" data-tam="' + (vid || '') + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>Na seleção' + sufixo + ' · remover</button>'
      : '<button class="botao botao--cheio" data-selecionar="' + p.id + '" data-tam="' + (vid || '') + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Adicionar à seleção' + sufixo + '</button>';
  }

  /* =====================================================================
     MINHA SELEÇÃO
     O cliente junta vários perfumes (cada um no tamanho escolhido) e envia
     a lista inteira pelo WhatsApp para o vendedor fechar a venda.
     Fica salva no navegador dele (localStorage).
     Cada item: { id: <produto>, v: <id do tamanho ou null> }.
     O mesmo perfume pode entrar em tamanhos diferentes.
     ===================================================================== */
  var CHAVE_SELECAO = 'baroma-selecao';
  var selecao = carregarSelecao();

  function carregarSelecao() {
    var bruto = [];
    try { bruto = JSON.parse(localStorage.getItem(CHAVE_SELECAO) || '[]'); } catch (e) {}
    if (!Array.isArray(bruto)) return [];
    var vistos = {};
    return bruto.map(function (x) {
      var it = typeof x === 'string' ? { id: x, v: null } : x; // versão antiga guardava só o id
      var p = it && produtoPorId(it.id);
      if (!p) return null;                                        // saiu do catálogo
      if (p.variacoes && p.variacoes.length && !variacao(p, it.v)) it.v = tamanhoPadrao(p);
      if (!(p.variacoes && p.variacoes.length)) it.v = null;
      var k = it.id + ':' + (it.v || '');
      if (vistos[k]) return null;
      vistos[k] = 1;
      return { id: it.id, v: it.v };
    }).filter(Boolean);
  }
  function salvarSelecao() {
    try { localStorage.setItem(CHAVE_SELECAO, JSON.stringify(selecao)); } catch (e) {}
  }
  function indiceNaSelecao(id, vid) {
    for (var i = 0; i < selecao.length; i++) if (selecao[i].id === id && (selecao[i].v || null) === (vid || null)) return i;
    return -1;
  }
  function naSelecao(id, vid) {
    if (vid === undefined) return selecao.some(function (s) { return s.id === id; }); // qualquer tamanho (cards)
    return indiceNaSelecao(id, vid) !== -1;
  }
  function produtoPorId(id) { return produtos.find(function (p) { return p.id === id; }); }

  function marcarCards(id) {
    var tem = naSelecao(id);
    document.querySelectorAll('.card[data-id="' + id + '"]').forEach(function (c) {
      c.classList.toggle('card--na-selecao', tem);
    });
  }

  function alternarSelecao(id, vid) {
    vid = vid || null;
    var i = indiceNaSelecao(id, vid), entrou = i === -1;
    if (entrou) selecao.push({ id: id, v: vid }); else selecao.splice(i, 1);
    salvarSelecao(); marcarCards(id); atualizarSelecao();
    return entrou;
  }

  function trocarTamanho(indice, vid) {
    var it = selecao[indice];
    if (!it) return;
    var dup = indiceNaSelecao(it.id, vid);
    if (dup !== -1 && dup !== indice) selecao.splice(indice, 1); // já tinha esse tamanho: junta
    else it.v = vid;
    salvarSelecao(); atualizarSelecao();
  }

  function nomeParaMensagem(p) {
    if (p.codigo) return 'Nº ' + p.codigo + ' ' + p.nome + ' (inspiração)';
    return p.nome + (p.linha ? ' (' + p.linha + ')' : '');
  }

  function itensSelecao() {
    return selecao.map(function (s, i) {
      var p = produtoPorId(s.id);
      return p ? { p: p, o: oferta(p, s.v), v: s.v, i: i } : null;
    }).filter(Boolean);
  }

  function mensagemSelecao(itens) {
    var linhas = itens.map(function (it, n) {
      var o = it.o;
      var preco = !o.disponivel ? 'esgotado, me avise quando chegar'
        : o.preco == null ? 'preço a consultar'
        : (o.aPartir ? 'a partir de ' : '') + moeda(o.preco);
      return (n + 1) + '. ' + nomeParaMensagem(it.p) + (o.tam ? ' · ' + o.tam : '') + ' — ' + preco;
    });
    var t = totalSelecao(itens);
    return 'Olá! Montei minha seleção no catálogo da Baroma:\n\n' + linhas.join('\n') +
      (t.valor ? '\n\nTotal: ' + (t.aPartir ? 'a partir de ' : '') + moeda(t.valor) : '') +
      (t.consultar ? '\n(' + t.consultar + (t.consultar === 1 ? ' item esgotado ou a consultar)' : ' itens esgotados ou a consultar)') : '') +
      (NATAL && $('para-presente').checked ? '\n\nÉ para presente de Natal.' : '') +
      '\n\nPode me ajudar a finalizar?';
  }

  function totalSelecao(itens) {
    var valor = 0, aPartir = false, consultar = 0;
    itens.forEach(function (it) {
      var o = it.o;
      if (!o.disponivel || o.preco == null) { consultar++; return; }
      valor += o.preco; if (o.aPartir) aPartir = true;
    });
    return { valor: valor, aPartir: aPartir, consultar: consultar };
  }

  function atualizarSelecao() {
    var itens = itensSelecao();
    var n = itens.length;
    // botão flutuante
    el.abrirSelecao.hidden = n === 0;
    el.selecaoQtd.textContent = n;
    el.abrirSelecao.setAttribute('aria-label', 'Minha seleção, ' + n + (n === 1 ? ' item' : ' itens'));
    document.body.classList.toggle('tem-selecao', n > 0);
    // gaveta
    el.gavetaVazio.hidden = n > 0;
    el.gavetaRodape.hidden = n === 0;
    el.gavetaLista.innerHTML = itens.map(function (it) {
      var p = it.p, o = it.o;
      var mini = p.img && !p.codigo
        ? '<img src="' + esc(foto300(p.img)) + '" alt="" loading="lazy">' // miniatura: a de 300 sobra
        : '<span class="gaveta__mini-txt">' + (p.codigo ? 'Nº ' + esc(p.codigo) : esc((p.nome || '?').charAt(0))) + '</span>';
      var seletor = (p.variacoes || []).length > 1
        ? '<label class="gaveta__tam"><span class="sr-only">Tamanho</span><select data-trocar="' + it.i + '">' +
            p.variacoes.map(function (v) {
              return '<option value="' + v.id + '"' + (v.id === it.v ? ' selected' : '') + (v.disponivel || v.id === it.v ? '' : ' disabled') + '>' +
                esc(v.nome) + ' · ' + (v.disponivel ? (v.preco != null ? moeda(v.preco) : 'consultar') : 'esgotado') + '</option>';
            }).join('') +
          '</select></label>'
        : '';
      return '<li class="gaveta__item' + (o.disponivel ? '' : ' gaveta__item--esgotado') + '">' +
        '<button class="gaveta__mini" data-abrir="' + p.id + '" data-tam="' + (it.v || '') + '" aria-label="Ver ' + esc(p.nome) + '">' + mini + '</button>' +
        '<div class="gaveta__info">' +
          '<span class="card__linha">' + esc(rotulo(p)) + '</span>' +
          '<strong>' + esc(p.nome) + '</strong>' +
          seletor +
          (seletor && o.disponivel ? '' : '<span class="gaveta__preco">' + (!o.disponivel ? (o.tam ? o.tam + ' esgotado' : 'Esgotado') : o.preco == null ? 'Preço a consultar'
            : (o.aPartir ? 'a partir de ' : '') + moeda(o.preco)) + '</span>') +
        '</div>' +
        '<button class="gaveta__remover" data-remover="' + p.id + '" data-tam="' + (it.v || '') + '" aria-label="Remover ' + esc(p.nome) + ' da seleção">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '</li>';
    }).join('');
    var t = totalSelecao(itens);
    el.gavetaTotal.innerHTML = t.valor ? (t.aPartir ? '<small>a partir de</small> ' : '') + moeda(t.valor) : 'A consultar';
    el.gavetaNota.hidden = !(t.valor && t.consultar);
    el.gavetaNota.textContent = t.consultar === 1
      ? '+ 1 item esgotado ou a consultar, o vendedor confirma com você.'
      : '+ ' + t.consultar + ' itens esgotados ou a consultar, o vendedor confirma com você.';
    el.enviarSelecao.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(mensagemSelecao(itens));
  }

  /* =====================================================================
     NATAL: flocos de neve ao clicar nos botões de ação
     Só na temporada (classe .natal no <html>, ver <head> do index.html) e
     nunca para quem pediu "reduzir movimento" no sistema.
     Botões: Adicionar à seleção (ao entrar), Comprar e Enviar seleção.
     ===================================================================== */
  var NATAL = document.documentElement.classList.contains('natal');
  var FLOCOS = 12;
  var FLOCO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7' +
    'M12 2 9.8 4.2M12 2l2.2 2.2M12 22l-2.2-2.2M12 22l2.2-2.2M3.3 7l3 .8M3.3 7l.8-3M20.7 17l-3-.8M20.7 17l-.8 3' +
    'M3.3 17l.8 3M3.3 17l3-.8M20.7 7l-.8-3M20.7 7l-3 .8"/></svg>';

  // onde nascem os flocos: no ponto do clique, ou no centro do botão (teclado)
  function pontoDoClique(e, alvo) {
    if (e && (e.clientX || e.clientY)) return { x: e.clientX, y: e.clientY };
    var r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // `pai`: um <dialog> aberto fica por cima de tudo, então os flocos nascem dentro dele
  function nevar(ponto, pai) {
    if (!NATAL || !document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pai = pai || document.body;
    for (var i = 0; i < FLOCOS; i++) {
      var f = document.createElement('span');
      f.className = 'floco' + (i % 3 === 0 ? ' floco--vermelho' : '');
      f.innerHTML = FLOCO_SVG;
      f.style.left = ponto.x + 'px';
      f.style.top = ponto.y + 'px';
      f.style.fontSize = (9 + Math.random() * 11) + 'px';
      pai.appendChild(f);
      // espalha em leque para cima e depois cai girando
      var ang = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.3;
      var dist = 45 + Math.random() * 70;
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
      var giro = (Math.random() - .5) * 360;
      f.animate([
        { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(' + giro / 2 + 'deg)', opacity: 1, offset: .35 },
        { transform: 'translate(calc(-50% + ' + dx * 1.3 + 'px), calc(-50% + ' + (dy + 90) + 'px)) rotate(' + giro + 'deg) scale(.7)', opacity: 0 }
      ], { duration: 1000 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)' })
        .onfinish = (function (no) { return function () { no.remove(); }; })(f);
    }
  }

  var avisoTimer;
  function avisar(texto) {
    $('aviso-texto').textContent = texto;
    el.aviso.hidden = false;
    el.aviso.classList.remove('aviso--sai');
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () {
      el.aviso.classList.add('aviso--sai');
      setTimeout(function () { el.aviso.hidden = true; }, 300);
    }, 3200);
  }

  function abrirGaveta() {
    if (el.modal.open) el.modal.close();
    el.aviso.hidden = true;
    if (el.gaveta.showModal) el.gaveta.showModal();
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-abrir]');
    if (b) {
      if (el.gaveta.open) el.gaveta.close();
      abrir(b.dataset.abrir, b.dataset.tam || null);
      return;
    }
    // Adicionar/remover no popup: ao adicionar, fecha o popup para a pessoa continuar escolhendo
    var tb = e.target.closest('.tamanho[data-tam]');
    if (tb && modalAtual) { modalAtual.vid = tb.dataset.tam; atualizarModal(); return; }
    var s = e.target.closest('[data-selecionar]');
    if (s) {
      var p = produtoPorId(s.dataset.selecionar), vid = s.dataset.tam || null;
      var entrou = alternarSelecao(p.id, vid);
      if (entrou) {
        var ponto = pontoDoClique(e, s); // antes de fechar: depois o botão some
        el.modal.close();
        nevar(ponto);
        var v = variacao(p, vid);
        avisar(p.nome + (v && p.variacoes.length > 1 ? ' (' + v.nome + ')' : '') + ' entrou na sua seleção');
      } else {
        atualizarModal();
      }
      return;
    }
    var r = e.target.closest('[data-remover]');
    if (r) alternarSelecao(r.dataset.remover, r.dataset.tam || null);
  });
  // Flocos nos botões marcados com data-neve (Comprar e Enviar seleção)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-neve]');
    if (a) nevar(pontoDoClique(e, a), a.closest('dialog[open]'));
  });
  $('para-presente').addEventListener('change', atualizarSelecao);
  el.gavetaLista.addEventListener('change', function (e) {
    var s = e.target.closest('[data-trocar]');
    if (s) trocarTamanho(+s.dataset.trocar, s.value);
  });
  el.abrirSelecao.addEventListener('click', abrirGaveta);
  $('aviso-ver').addEventListener('click', abrirGaveta);
  $('gaveta-fechar').addEventListener('click', function () { el.gaveta.close(); });
  el.gaveta.addEventListener('click', function (e) { if (e.target === el.gaveta) el.gaveta.close(); });
  $('limpar-selecao').addEventListener('click', function () {
    if (!confirm('Limpar todos os perfumes da sua seleção?')) return;
    var ids = selecao.map(function (s) { return s.id; });
    selecao = []; salvarSelecao(); atualizarSelecao(); ids.forEach(marcarCards);
  });
  el.subs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sub]');
    if (!b) return;
    estado.sub = b.dataset.sub || null; atualizarCategoria();
  });
  var espera;
  el.busca.addEventListener('input', function () {
    clearTimeout(espera);
    espera = setTimeout(function () { estado.busca = el.busca.value; atualizarCategoria(); }, 120);
  });
  el.ordem.addEventListener('change', function () { estado.ordem = el.ordem.value; desenharGrade(); });
  el.esgotados.addEventListener('change', function () { estado.esgotados = el.esgotados.checked; atualizarCategoria(); });
  $('modal-fechar').addEventListener('click', function () { el.modal.close(); });
  el.modal.addEventListener('click', function (e) { if (e.target === el.modal) el.modal.close(); });

  $('alternar-tema').addEventListener('click', function () {
    var novo = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = novo;
    try { localStorage.setItem('baroma-tema', novo); } catch (e) {}
  });

  /* ---------- rodapé ---------- */
  $('ano').textContent = new Date().getFullYear();
  if (window.BAROMA_ATUALIZADO) {
    var d = window.BAROMA_ATUALIZADO.split('-');
    $('atualizado').textContent = 'Catálogo atualizado em ' + d[2] + '/' + d[1] + '/' + d[0];
  }

  // Menu do topo: esconde os links de grupos vazios (ver grupo())
  document.querySelectorAll('.topo__nav a[href^="#/"]').forEach(function (a) {
    var id = a.getAttribute('href').slice(2);
    var existe = GRUPOS.some(function (g) { return g.id === id; });
    if (existe && !grupo(id)) a.hidden = true;
  });
  desenharHome();
  rotear();
  atualizarSelecao();
  salvarSelecao(); // regrava sem os itens que saíram do catálogo
  sairDoLoader();

  /* ---------- tela de abertura ---------- */
  /* Sai quando as fontes e a página carregaram, respeitando:
     - um tempo mínimo, para não "piscar" em conexão rápida;
     - um tempo máximo, para nunca prender o visitante em conexão lenta. */
  function sairDoLoader() {
    var loader = $('loader');
    if (!loader) return;
    var MIN = 900, MAX = 3500;
    var inicio = (window.performance && performance.now) ? performance.now() : 0;
    var pronto = Promise.all([
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
      new Promise(function (ok) {
        if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok, { once: true });
      })
    ]);
    var limite = new Promise(function (ok) { setTimeout(ok, MAX); });
    var feito = false;
    Promise.race([pronto, limite]).then(function () {
      var falta = Math.max(0, MIN - ((window.performance ? performance.now() : MIN) - inicio));
      setTimeout(function () {
        if (feito) return; feito = true;
        loader.classList.add('loader--saindo');
        var remover = function () { if (loader.parentNode) loader.parentNode.removeChild(loader); };
        loader.addEventListener('animationend', function (e) { if (e.target === loader) remover(); });
        setTimeout(remover, 1000); // garantia, caso o animationend não dispare
      }, falta);
    });
  }
})();
