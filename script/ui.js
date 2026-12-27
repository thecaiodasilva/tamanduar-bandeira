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
