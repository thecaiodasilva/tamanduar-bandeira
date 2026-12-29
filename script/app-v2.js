/* ================= TAMANDUÁS-BANDEIRA RC — SCRIPTS ================= */
(function () {
  'use strict';

  /* -------- header ao rolar (fixo sempre) -------- */
  var header = document.getElementById('header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 10); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* -------- menu mobile -------- */
  var navToggle = document.getElementById('nav-toggle');
  var navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var isDropdownTrigger =
          a.parentElement &&
          a.parentElement.classList.contains('has-dropdown') &&
          a === a.parentElement.querySelector(':scope > a');

        // No mobile, clicar em "O Time" só abre/fecha o submenu
        if (isDropdownTrigger && window.innerWidth <= 980) {
          e.preventDefault();
          a.parentElement.classList.toggle('open');
          return;
        }

        // Qualquer outro link fecha o menu mobile e reseta os submenus
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navLinks.querySelectorAll('.has-dropdown.open').forEach(function (d) {
          d.classList.remove('open');
        });
      });
    });
  }

  /* -------- slider do hero (só na home) -------- */
  var slider = document.getElementById('hero-slider');
  if (slider) {
    var slides = slider.querySelectorAll('.slide');
    var dotsBox = slider.querySelector('.slider-dots');
    var prevBtn = slider.querySelector('.slider-arrow.prev');
    var nextBtn = slider.querySelector('.slider-arrow.next');
    var current = 0;
    var timer = null;
    var INTERVAL = 5000;

    // cria bolinhas
    slides.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.className = 'dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Ir para slide ' + (i + 1));
      dot.addEventListener('click', function () { goTo(i); });
      dotsBox.appendChild(dot);
    });
    var dots = dotsBox.querySelectorAll('.dot');

    function goTo(index) {
      if (!slides.length) return;
      slides[current].classList.remove('active');
      dots[current].classList.remove('active');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('active');
      dots[current].classList.add('active');
      dots.forEach(function (dot, i) { dot.setAttribute('aria-current', i === current ? 'true' : 'false'); });
      resetTimer();
    }
    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    function resetTimer() {
      clearInterval(timer);
      if (slides.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !slider.contains(document.activeElement)) timer = setInterval(next, INTERVAL);
    }

    if (slides.length) slides[0].classList.add('active');
    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);

    // pausa no hover
    slider.addEventListener('mouseenter', function () { clearInterval(timer); });
    slider.addEventListener('mouseleave', resetTimer);
    slider.addEventListener('focusin', function () { clearInterval(timer); });
    slider.addEventListener('focusout', function (e) { if (!slider.contains(e.relatedTarget)) resetTimer(); });

    // pausa quando a aba não está visível
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearInterval(timer);
      else resetTimer();
    });

    resetTimer();
  }

  /* -------- animação de entrada -------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  /* -------- contadores -------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var cntObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = Number(el.dataset.count);
        var suffix = el.dataset.suffix || '';
        var cur = 0;
        var step = Math.max(1, Math.round(target / 40));
        var t = setInterval(function () {
          cur += step;
          if (cur >= target) { cur = target; clearInterval(t); }
          el.textContent = cur + suffix;
        }, 28);
        obs.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cntObs.observe(el); });
  }

  /* -------- toast -------- */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* -------- carrinho (só na página da loja) -------- */
  var drawer = document.getElementById('cart-drawer');
  if (drawer) {
    var CART_STORAGE_KEY = 'tamandua_carrinho';
    var badge = document.getElementById('cart-count');
    var overlay = document.getElementById('overlay');
    var cartBody = document.getElementById('cart-body');
    var cartTotalEl = document.getElementById('cart-total');
    var cartBtn = document.getElementById('cart-btn');

    var money = function (v) {
      return 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
    };

    function getCartArray() {
      try {
        return JSON.parse(localStorage.getItem(CART_STORAGE_KEY)) || [];
      } catch (e) {
        return [];
      }
    }

    function saveCartArray(arr) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(arr));
    }

    function renderCart() {
      var cartArr = getCartArray();
      var count = 0, total = 0;
      cartBody.innerHTML = '';

      if (cartArr.length === 0) {
        cartBody.innerHTML = '<p class="cart-empty">Seu carrinho está vazio.<br>Escolha um produto da loja oficial.</p>';
      }

      cartArr.forEach(function (item) {
        count += item.quantidade;
        total += item.quantidade * Number(item.preco);
        var row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML =
          '<div class="ci-info"><strong>' + item.nome + '</strong>' +
          '<span>' + item.quantidade + ' × ' + money(item.preco) + '</span></div>' +
          '<div class="ci-actions">' +
          '<button class="qty" data-action="dec" data-id="' + item.product_id + '" aria-label="Remover um">−</button>' +
          '<button class="qty" data-action="inc" data-id="' + item.product_id + '" aria-label="Adicionar um">+</button>' +
          '</div>';
        cartBody.appendChild(row);
      });

      cartTotalEl.textContent = money(total);
      if (badge) {
        badge.textContent = count;
        badge.style.display = count ? 'grid' : 'none';
      }
    }

    function openCart() {
      drawer.classList.add('open');
      overlay.classList.add('show');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
    }

    function closeCart() {
      if (drawer.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      drawer.classList.remove('open');
      overlay.classList.remove('show');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
    }

    if (cartBtn) cartBtn.addEventListener('click', openCart);
    document.getElementById('cart-close').addEventListener('click', closeCart);
    overlay.addEventListener('click', closeCart);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

    cartBody.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var id = btn.dataset.id;
      var cartArr = getCartArray();
      var idx = cartArr.findIndex(function (i) { return String(i.product_id) === String(id); });
      if (idx === -1) return;

      if (btn.dataset.action === 'inc') {
        cartArr[idx].quantidade += 1;
      } else {
        cartArr[idx].quantidade -= 1;
        if (cartArr[idx].quantidade <= 0) cartArr.splice(idx, 1);
      }
      saveCartArray(cartArr);
      renderCart();
    });

    document.getElementById('checkout').addEventListener('click', async function () {
      var cartArr = getCartArray();
      if (cartArr.length === 0) {
        showToast('Seu carrinho está vazio.');
        return;
      }

      if (typeof obterMeuPerfil !== 'function' || typeof criarPedido !== 'function') {
        showToast('Erro: supabase-config.js não carregado.');
        return;
      }

      var perfil = await obterMeuPerfil();
      if (!perfil) {
        if (confirm('Faça login ou cadastre-se para finalizar o pedido e acompanhar a entrega. Ir para o login?')) {
          window.location.href = 'login.html';
        }
        return;
      }

      var res = await criarPedido(cartArr);
      if (!res.ok) {
        showToast('Erro ao registrar pedido: ' + res.error);
        return;
      }

      renderCart();
      closeCart();
      console.log('Retorno de criarPedido:', res);

      var orderId = (res.pedido && res.pedido.id) || (res.order && res.order.id) || res.order_id || res.id;
      if (!orderId) {
        showToast('Pedido salvo, mas o ID não retornou.');
        console.error('Faltou orderId no retorno:', res);
        return;
      }

      if (typeof iniciarPagamentoMercadoPago !== 'function') {
        showToast('Erro: função iniciarPagamentoMercadoPago não encontrada.');
        return;
      }

      showToast('Redirecionando para o Mercado Pago...');
      var pag = await iniciarPagamentoMercadoPago(orderId);
      console.log('Retorno Mercado Pago:', pag);

      if (pag && pag.ok && pag.url) {
        window.location.href = pag.url;
        return;
      }
      showToast('Pedido salvo! ' + ((pag && pag.error) || 'Sem URL de pagamento.'));
    });

    async function carregarProdutosPublicos() {
      var grid = document.getElementById('grid-produtos-publicos');
      if (!grid || typeof listarProdutosPorTipo !== 'function') return;

      var produtos = await listarProdutosPorTipo(false); // false = loja pública
      if (!produtos.length) {
        window.exibirEstadoVazio(grid, 'Nenhum produto disponível', 'Volte mais tarde para conferir a loja.');
        return;
      }

      grid.innerHTML = produtos.map(function (p, idx) {
        var imgHtml = p.imagem_url
          ? '<img src="' + p.imagem_url + '" alt="' + p.nome + '" style="width:100%;height:100%;object-fit:cover;position:relative;z-index:2;">'
          : '<span>TB</span>';

        return (
          '<article class="product">' +
            '<div class="product-img img-' + ((idx % 6) + 1) + '">' + imgHtml + '</div>' +
            '<div class="product-body">' +
              '<h3>' + p.nome + '</h3>' +
              '<p class="product-desc">' + (p.descricao || 'Produto oficial do Tamanduás-Bandeira Rugby Clube.') + '</p>' +
              '<div class="product-foot">' +
                '<strong>' + money(p.preco) + '</strong>' +
                '<button class="btn btn-primary btn-sm" ' +
                  'data-add="' + p.nome.replace(/"/g, '&quot;') + '" ' +
                  'data-id="' + p.id + '" ' +
                  'data-price="' + p.preco + '">Adicionar</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      grid.querySelectorAll('[data-add]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.dataset.id;
          var name = btn.dataset.add;
          var price = Number(btn.dataset.price);
          var cartArr = getCartArray();
          var existente = cartArr.find(function (i) { return String(i.product_id) === String(id); });

          if (existente) {
            existente.quantidade += 1;
          } else {
            cartArr.push({
              product_id: id,
              nome: name,
              preco: price,
              quantidade: 1
            });
          }
          saveCartArray(cartArr);
          renderCart();

          if (badge) {
            badge.classList.add('pop');
            setTimeout(function () { badge.classList.remove('pop'); }, 250);
          }

          btn.classList.add('added');
          btn.innerHTML = 'Adicionado <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4 4L19 6"/></svg>';
          setTimeout(function () {
            btn.classList.remove('added');
            btn.textContent = 'Adicionar';
          }, 900);

          showToast(name + ' adicionado ao carrinho');
        });
      });
    }

    carregarProdutosPublicos();
    renderCart();
  }

  /* -------- formulário de contato -------- */
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.nome.value.trim() || !form.email.value.trim() || !form.mensagem.value.trim()) {
        showToast('Preencha todos os campos obrigatórios.');
        return;
      }
      showToast('Mensagem enviada! Responderemos em breve.');
      form.reset();
    });
  }

  /* -------- ano no rodapé -------- */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* -------- abas de jogos (Amistosos / Campeonatos) -------- */
  var jogosTabs = document.getElementById('jogos-tabs');
  if (jogosTabs) {
    var tabBtns = jogosTabs.querySelectorAll('button[data-tab]');
    var tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.dataset.tab;

        tabBtns.forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        tabPanels.forEach(function (p) {
          var isTarget = p.dataset.panel === target;
          p.classList.toggle('active', isTarget);
          if (isTarget) {
            // garante que os .reveal do painel apareçam imediatamente
            p.querySelectorAll('.reveal').forEach(function (el) {
              el.classList.add('visible');
            });
          }
        });
      });
    });
  }
})();

