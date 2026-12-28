/* Componentes compartilhados de apresentação */
window.exibirEstadoVazio = function (elemento, titulo, descricao) {
  if (!elemento) return;
  var bloco = document.createElement('div');
  bloco.className = 'empty-state';
  var chamada = document.createElement('strong');
  chamada.textContent = titulo;
  bloco.appendChild(chamada);
  if (descricao) {
    var texto = document.createElement('p');
    texto.textContent = descricao;
    bloco.appendChild(texto);
  }
  elemento.replaceChildren(bloco);
};

document.addEventListener('DOMContentLoaded', function () {
  var contas = document.querySelectorAll('.account-link[data-member-href]');
  if (contas.length && typeof supabaseClient !== 'undefined' && supabaseClient.auth) {
    contas.forEach(function (link) {
      var destinoLogin = link.getAttribute('href');
      supabaseClient.auth.onAuthStateChange(function (_evento, sessao) {
        link.setAttribute('href', sessao ? link.dataset.memberHref : destinoLogin);
      });
    });
  }
  document.querySelectorAll('.nav-links').forEach(function (nav) {
    nav.setAttribute('aria-label', 'Navegação principal');
  });
  var menu = document.getElementById('nav-toggle');
  if (menu) menu.setAttribute('aria-controls', 'nav-links');
  var toast = document.getElementById('toast');
  if (toast) {
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
  }
});
