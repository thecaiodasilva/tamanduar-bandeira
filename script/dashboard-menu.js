/* Seletor de navegação dos painéis em telas menores. */
(function () {
  'use strict';

  var sidebar = document.querySelector('.dashboard-page .dash-sidebar');
  if (!sidebar) return;
  var toggle = sidebar.querySelector('.dash-menu-toggle');
  var label = sidebar.querySelector('.dash-menu-label');
  var nav = sidebar.querySelector('.dash-nav');
  if (!toggle || !label || !nav) return;
  var mobile = window.matchMedia('(max-width: 900px)');

  function syncLabel() {
    var active = nav.querySelector('button[data-tab].active');
    if (active) label.textContent = active.textContent.trim();
  }

  function setOpen(open) {
    sidebar.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', function () {
    if (mobile.matches) setOpen(!sidebar.classList.contains('is-menu-open'));
  });
  nav.addEventListener('click', function (event) {
    var option = event.target.closest('button[data-tab], a');
    if (!option || !mobile.matches) return;
    syncLabel();
    setOpen(false);
    if (option.matches('button[data-tab]')) toggle.focus();
  });
  document.addEventListener('pointerdown', function (event) {
    if (!toggle.contains(event.target) && !nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && sidebar.classList.contains('is-menu-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  sidebar.addEventListener('focusout', function (event) {
    if (!toggle.contains(event.relatedTarget) && !nav.contains(event.relatedTarget)) setOpen(false);
  });
  new MutationObserver(syncLabel).observe(nav, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class']
  });
  mobile.addEventListener('change', function () { setOpen(false); });
  syncLabel();
})();
