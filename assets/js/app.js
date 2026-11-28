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
  function grupo(id) {
    for (var i = 0; i < GRUPOS.length; i++) if (GRUPOS[i].id === id) return GRUPOS[i];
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
  function linkWhats(p) {
    var nome = (p.codigo ? p.codigo + ' ' : '') + p.nome + (p.linha && !p.codigo ? ' (' + p.linha + ')' : '');
    var msg = p.disponivel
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
      ? '<img src="' + esc(p.img) + '" alt="' + esc(p.nome) + '" loading="lazy" decoding="async">'
      : '<span class="card__sem-foto"><img src="branding/favicon.png" alt=""></span>';
    return selo + img;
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
          '<a class="botao botao--cheio" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.disponivel ? 'Comprar' : 'Ver na loja') + '</a>' +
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

  /* ---------- modal ---------- */
  function abrir(id) {
    var p = produtos.find(function (x) { return x.id === id; });
    if (!p) return;
    var nota = p.grupo === 'inspirados'
      ? 'Fragrância inspirada em ' + esc(p.nome) + '. Confira tamanhos, preços e formas de pagamento na loja.'
      : p.grupo === 'casa'
        ? 'Para perfumar ambientes, roupas de cama e tecidos.'
        : 'Produto original. Confira tamanhos, detalhes e formas de pagamento na loja.';
    el.modalCorpo.innerHTML =
      '<div class="modal__foto">' + fotoHTML(p).replace(' loading="lazy"', '') + '</div>' +
      '<div class="modal__info">' +
        '<span class="sobretitulo">' + esc(rotulo(p)) + (p.sub && p.sub !== p.linha ? ' · ' + esc(p.sub) : '') + '</span>' +
        '<h2 id="modal-nome">' + esc(p.nome) + '</h2>' +
        '<p class="modal__preco">' + precoHTML(p) + '</p>' +
        '<p class="modal__nota">' + nota + '</p>' +
        '<div class="modal__acoes">' +
          botaoSelecaoHTML(p) +
          '<div class="modal__acoes-linha">' +
            '<a class="botao botao--contorno" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.disponivel ? 'Comprar na loja' : 'Ver na loja') + '</a>' +
            '<a class="botao botao--contorno botao-whats" href="' + linkWhats(p) + '" target="_blank" rel="noopener" aria-label="' + (p.disponivel ? 'Tirar dúvida' : 'Avise-me') + ' pelo WhatsApp" title="' + (p.disponivel ? 'Tirar dúvida' : 'Avise-me') + ' pelo WhatsApp">' + ICONE_WHATS + '</a>' +
          '</div>' +
          '<p class="modal__dica">Junte vários perfumes na sua seleção e envie tudo de uma vez para o nosso vendedor pelo WhatsApp.</p>' +
        '</div>' +
      '</div>';
    if (el.modal.showModal) el.modal.showModal(); else window.open(p.url, '_blank');
  }
  function botaoSelecaoHTML(p) {
    return naSelecao(p.id)
      ? '<button class="botao botao--contorno botao--selecionado" data-selecionar="' + p.id + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>Na seleção · remover</button>'
      : '<button class="botao botao--cheio" data-selecionar="' + p.id + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Adicionar à seleção</button>';
  }

  /* =====================================================================
     MINHA SELEÇÃO
     O cliente junta vários perfumes e envia a lista inteira pelo WhatsApp
     para o vendedor fechar a venda. Fica salva no navegador dele
     (localStorage), então sobrevive a recarregar a página.
     ===================================================================== */
  var CHAVE_SELECAO = 'baroma-selecao';
  var selecao = carregarSelecao();

  function carregarSelecao() {
    var ids = [];
    try { ids = JSON.parse(localStorage.getItem(CHAVE_SELECAO) || '[]'); } catch (e) {}
    // descarta o que saiu do catálogo desde a última visita
    return Array.isArray(ids) ? ids.filter(function (id) { return produtos.some(function (p) { return p.id === id; }); }) : [];
  }
  function salvarSelecao() {
    try { localStorage.setItem(CHAVE_SELECAO, JSON.stringify(selecao)); } catch (e) {}
  }
  function naSelecao(id) { return selecao.indexOf(id) !== -1; }
  function produtoPorId(id) { return produtos.find(function (p) { return p.id === id; }); }

  function alternarSelecao(id) {
    var entrou = !naSelecao(id);
    if (entrou) selecao.push(id); else selecao.splice(selecao.indexOf(id), 1);
    salvarSelecao();
    document.querySelectorAll('.card[data-id="' + id + '"]').forEach(function (c) {
      c.classList.toggle('card--na-selecao', entrou);
    });
    atualizarSelecao();
    return entrou;
  }

  function nomeParaMensagem(p) {
    if (p.codigo) return 'Nº ' + p.codigo + ' ' + p.nome + ' (inspiração)';
    return p.nome + (p.linha ? ' (' + p.linha + ')' : '');
  }

  function mensagemSelecao(itens) {
    var linhas = itens.map(function (p, i) {
      var preco = !p.disponivel ? 'esgotado, me avise quando chegar'
        : p.preco == null ? 'preço a consultar'
        : (p.aPartir ? 'a partir de ' : '') + moeda(p.preco);
      return (i + 1) + '. ' + nomeParaMensagem(p) + ' — ' + preco;
    });
    var t = totalSelecao(itens);
    return 'Olá! Montei minha seleção no catálogo da Baroma:\n\n' + linhas.join('\n') +
      (t.valor ? '\n\nTotal estimado: ' + (t.aPartir ? 'a partir de ' : '') + moeda(t.valor) : '') +
      '\n\nPode me ajudar a finalizar?';
  }

  function totalSelecao(itens) {
    var valor = 0, aPartir = false, consultar = 0;
    itens.forEach(function (p) {
      if (!p.disponivel || p.preco == null) { consultar++; return; }
      valor += p.preco; if (p.aPartir) aPartir = true;
    });
    return { valor: valor, aPartir: aPartir, consultar: consultar };
  }

  function atualizarSelecao() {
    var itens = selecao.map(produtoPorId).filter(Boolean);
    var n = itens.length;
    // botão flutuante
    el.abrirSelecao.hidden = n === 0;
    el.selecaoQtd.textContent = n;
    el.abrirSelecao.setAttribute('aria-label', 'Minha seleção, ' + n + (n === 1 ? ' item' : ' itens'));
    document.body.classList.toggle('tem-selecao', n > 0);
    // gaveta
    el.gavetaVazio.hidden = n > 0;
    el.gavetaRodape.hidden = n === 0;
    el.gavetaLista.innerHTML = itens.map(function (p) {
      var mini = p.img && !p.codigo
        ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">'
        : '<span class="gaveta__mini-txt">' + (p.codigo ? 'Nº ' + esc(p.codigo) : esc((p.nome || '?').charAt(0))) + '</span>';
      return '<li class="gaveta__item' + (p.disponivel ? '' : ' gaveta__item--esgotado') + '">' +
        '<button class="gaveta__mini" data-abrir="' + p.id + '" aria-label="Ver ' + esc(p.nome) + '">' + mini + '</button>' +
        '<div class="gaveta__info">' +
          '<span class="card__linha">' + esc(rotulo(p)) + '</span>' +
          '<strong>' + esc(p.nome) + '</strong>' +
          '<span class="gaveta__preco">' + (!p.disponivel ? 'Esgotado' : p.preco == null ? 'Preço a consultar'
            : (p.aPartir ? 'a partir de ' : '') + moeda(p.preco)) + '</span>' +
        '</div>' +
        '<button class="gaveta__remover" data-remover="' + p.id + '" aria-label="Remover ' + esc(p.nome) + ' da seleção">' +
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
      abrir(b.dataset.abrir);
      return;
    }
    // Adicionar/remover no popup: ao adicionar, fecha o popup para a pessoa continuar escolhendo
    var s = e.target.closest('[data-selecionar]');
    if (s) {
      var p = produtoPorId(s.dataset.selecionar);
      var entrou = alternarSelecao(s.dataset.selecionar);
      if (entrou) {
        el.modal.close();
        avisar(p.nome + ' entrou na sua seleção');
      } else {
        s.outerHTML = botaoSelecaoHTML(p);
      }
      return;
    }
    var r = e.target.closest('[data-remover]');
    if (r) alternarSelecao(r.dataset.remover);
  });
  el.abrirSelecao.addEventListener('click', abrirGaveta);
  $('aviso-ver').addEventListener('click', abrirGaveta);
  $('gaveta-fechar').addEventListener('click', function () { el.gaveta.close(); });
  el.gaveta.addEventListener('click', function (e) { if (e.target === el.gaveta) el.gaveta.close(); });
  $('limpar-selecao').addEventListener('click', function () {
    if (!confirm('Limpar todos os perfumes da sua seleção?')) return;
    selecao.slice().forEach(alternarSelecao);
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
