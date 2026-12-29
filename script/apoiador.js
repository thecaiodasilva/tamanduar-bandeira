/* Histórico visual de compras do apoiador. */
const statusCompra = {
  aguardando_pagamento: 'Pendente', pendente: 'Pendente',
  pago: 'Pago', aprovado: 'Aprovado', em_producao: 'Em produção',
  entregue: 'Entregue', cancelado: 'Cancelado'
};
const statusPago = new Set(['pago', 'aprovado', 'em_producao', 'entregue']);
const statusPendente = new Set(['aguardando_pagamento', 'pendente']);

function moedaApoiador(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function elementoCompra(tag, texto, classe) {
  const el = document.createElement(tag);
  if (texto != null) el.textContent = texto;
  if (classe) el.className = classe;
  return el;
}

function mostrarComprasApoiador(pedidos) {
  const lista = document.getElementById('supportOrders');
  lista.replaceChildren();
  const pagos = pedidos.filter(p => statusPago.has(p.status));
  document.getElementById('supportTotal').textContent = pedidos.length;
  document.getElementById('supportPaid').textContent = pagos.length;
  document.getElementById('supportPending').textContent = pedidos.filter(p => statusPendente.has(p.status)).length;
  document.getElementById('supportSpent').textContent = moedaApoiador(pagos.reduce((soma, p) => soma + Number(p.total || 0), 0));
  if (!pedidos.length) {
    const vazio = elementoCompra('div', null, 'empty-state');
    vazio.append(elementoCompra('strong', 'Você ainda não tem compras'));
    vazio.append(elementoCompra('p', 'Conheça os produtos da Loja Oficial do clube.'));
    const loja = elementoCompra('a', 'Visitar Loja Oficial', 'btn btn-primary');
    loja.href = 'loja.html';
    vazio.append(loja);
    lista.append(vazio);
    return;
  }
  pedidos.forEach(p => {
    const card = elementoCompra('article', null, 'treino-card support-order');
    const cabecalho = elementoCompra('div', null, 'support-order-head');
    cabecalho.append(elementoCompra('strong', 'Pedido ' + p.id));
    const classe = statusPago.has(p.status) ? 'pago' : statusPendente.has(p.status) ? 'pendente' : p.status === 'cancelado' ? 'cancelado' : 'apoiador';
    cabecalho.append(elementoCompra('span', statusCompra[p.status] || p.status || 'Sem status', 'role-badge ' + classe));
    card.append(cabecalho);
    const data = p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : 'Data não informada';
    card.append(elementoCompra('p', data, 'muted'));
    const itens = elementoCompra('ul', null, 'support-order-items');
    (p.order_items || []).forEach(item => {
      const tamanho = item.tamanho ? ' · Tamanho ' + item.tamanho : '';
      itens.append(elementoCompra('li', (item.quantidade || 0) + ' × ' + (item.products?.nome || 'Produto') + tamanho));
    });
    card.append(itens);
    card.append(elementoCompra('strong', 'Total: ' + moedaApoiador(p.total)));
    if (p.status_entrega) card.append(elementoCompra('p', 'Entrega: ' + p.status_entrega, 'muted'));
    const entrega = p.link_entrega || p.url_rastreio;
    if (entrega) {
      try {
        const url = new URL(entrega);
        if (['https:', 'http:'].includes(url.protocol)) {
          const link = elementoCompra('a', 'Acompanhar entrega', 'link-comp');
          link.href = url.href;
          card.append(link);
        }
      } catch (_) { /* Link de entrega indisponível. */ }
    }
    lista.append(card);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const pedidos = await listarMeusPedidos();
    mostrarComprasApoiador(pedidos);
  } catch (_) {
    document.getElementById('supportOrders').textContent = 'Não foi possível carregar as compras. Tente novamente mais tarde.';
  }
  try {
    const perfil = await obterMeuPerfil();
    if (perfil?.nome) document.getElementById('supportName').textContent = 'Logado como: ' + perfil.nome;
  } catch (_) { /* Mantém o título da área. */ }
});
