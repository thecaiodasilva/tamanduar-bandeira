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
      resetTimer();
    }
    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    function resetTimer() {
      clearInterval(timer);
      if (slides.length > 1) timer = setInterval(next, INTERVAL);
    }

    if (slides.length) slides[0].classList.add('active');
    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);

    // pausa no hover
    slider.addEventListener('mouseenter', function () { clearInterval(timer); });
    slider.addEventListener('mouseleave', resetTimer);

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
    var cart = new Map();
    var badge = document.getElementById('cart-count');
    var overlay = document.getElementById('overlay');
    var cartBody = document.getElementById('cart-body');
    var cartTotalEl = document.getElementById('cart-total');

    var money = function (v) {
      return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '');
    };

    function renderCart() {
      var count = 0, total = 0;
      cartBody.innerHTML = '';
      if (cart.size === 0) {
        cartBody.innerHTML = '<p class="cart-empty">Seu carrinho está vazio.<br>Escolha um produto da loja oficial.</p>';
      }
      cart.forEach(function (item, id) {
        count += item.qty;
        total += item.qty * item.price;
        var row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML =
          '<div class="ci-info"><strong>' + item.name + '</strong>' +
          '<span>' + item.qty + ' × ' + money(item.price) + '</span></div>' +
          '<div class="ci-actions">' +
          '<button class="qty" data-action="dec" data-id="' + id + '" aria-label="Remover um">−</button>' +
          '<button class="qty" data-action="inc" data-id="' + id + '" aria-label="Adicionar um">+</button>' +
          '</div>';
        cartBody.appendChild(row);
      });
      cartTotalEl.textContent = money(total);
      badge.textContent = count;
      badge.style.display = count ? 'grid' : 'none';
    }

    function openCart() {
      drawer.classList.add('open');
      overlay.classList.add('show');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
    }
    function closeCart() {
      drawer.classList.remove('open');
      overlay.classList.remove('show');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
    }

    document.getElementById('cart-btn').addEventListener('click', openCart);
    document.getElementById('cart-close').addEventListener('click', closeCart);
    overlay.addEventListener('click', closeCart);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

    document.querySelectorAll('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.id;
        var name = btn.dataset.add;
        var price = Number(btn.dataset.price);
        var item = cart.get(id) || { name: name, price: price, qty: 0 };
        item.qty += 1;
        cart.set(id, item);
        renderCart();

        badge.classList.add('pop');
        setTimeout(function () { badge.classList.remove('pop'); }, 250);

        btn.classList.add('added');
        btn.textContent = 'Adicionado ✓';
        setTimeout(function () {
          btn.classList.remove('added');
          btn.textContent = 'Adicionar';
        }, 900);

        showToast(name + ' adicionado ao carrinho');
      });
    });

    cartBody.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var id = btn.dataset.id;
      var item = cart.get(id);
      if (!item) return;
      if (btn.dataset.action === 'inc') item.qty += 1;
      else { item.qty -= 1; if (item.qty <= 0) cart.delete(id); }
      renderCart();
    });

    document.getElementById('checkout').addEventListener('click', function () {
      if (cart.size === 0) { showToast('Seu carrinho está vazio.'); return; }
      cart.clear();
      renderCart();
      closeCart();
      showToast('Pedido enviado! Entraremos em contato para combinar pagamento e entrega.');
    });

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
