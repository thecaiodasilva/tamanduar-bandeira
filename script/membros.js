let perfilAtual = null;

function formatarMoeda(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

function formatarData(dataStr) {
  if (!dataStr) return '-';
  const partes = dataStr.split('T')[0].split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : dataStr;
}

function trocarAbaMembro(aba) {
  document.querySelectorAll('.membros-tabs button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === aba);
  });
  document.querySelectorAll('.tab-section').forEach(sec => {
    sec.classList.toggle('hidden', sec.id !== `sec-${aba}`);
  });
}

// --- 1. Lojinha do Atleta ---
function atualizarContadorCarrinho() {
  const carrinho = obterCarrinho();
  const totalQtd = carrinho.reduce((acc, i) => acc + i.quantidade, 0);
  const totalValor = carrinho.reduce((acc, i) => acc + i.preco * i.quantidade, 0);
  document.getElementById('cartCount').textContent =
    `${totalQtd} ${totalQtd === 1 ? 'item' : 'itens'} (${formatarMoeda(totalValor)})`;
}

async function carregarLojaAtleta() {
  const produtos = await listarProdutosPorTipo(true); // true = só atletas
  const grid = document.getElementById('gridProdutosAtleta');
  atualizarContadorCarrinho();

  if (!produtos.length) {
    window.exibirEstadoVazio(grid, 'Nenhum produto exclusivo', 'Os produtos aparecerão aqui quando estiverem disponíveis.');
    return;
  }

  grid.innerHTML = produtos.map((p, idx) => `
    <article class="product">
      <div class="product-img img-${(idx % 6) + 1}">
        ${p.imagem_url
          ? `<img src="${p.imagem_url}" alt="${p.nome}" style="width:100%;height:100%;object-fit:cover;position:relative;z-index:2;">`
          : `<span>TB</span>`
        }
      </div>
      <div class="product-body">
        <h3>${p.nome}</h3>
        <p class="product-desc">${p.descricao || 'Item exclusivo para atletas do clube.'}</p>
        <div class="product-foot">
          <strong>${formatarMoeda(p.preco)}</strong>
          <button type="button" class="btn btn-primary btn-sm"
            onclick='addProdutoAtleta(${JSON.stringify({ id: p.id, nome: p.nome, preco: p.preco })})'>
            Adicionar
          </button>
        </div>
      </div>
    </article>
  `).join('');
}


function addProdutoAtleta(produto) {
  adicionarAoCarrinho(produto, 1);
  atualizarContadorCarrinho();
}

async function finalizarPedidoAtleta() {
  const carrinho = obterCarrinho();
  if (!carrinho.length) {
    alert('Seu carrinho está vazio.');
    return;
  }

  const res = await criarPedido(carrinho);
  if (!res.ok) {
    alert('Erro ao finalizar pedido: ' + res.error);
    return;
  }

  atualizarContadorCarrinho();

  const orderId = res.pedido?.id;
  if (!orderId) {
    alert('Pedido registrado! Porém não foi possível abrir o Mercado Pago.');
    return;
  }

  const pag = await iniciarPagamentoMercadoPago(orderId);
  if (!pag.ok) {
    alert('Pedido registrado como aguardando pagamento, mas houve erro ao abrir o Mercado Pago: ' + pag.error);
    return;
  }

  window.location.href = pag.url;
}

// --- 2. Transparência ---
async function carregarTransparencia() {
  const itens = await listarTransparencia();
  const tbody = document.getElementById('tbodyTransparencia');

  let entradas = 0;
  let gastos = 0;
  itens.forEach(i => {
    const val = Number(i.valor || 0);
    if (i.tipo === 'entrada') entradas += val;
    else gastos += val;
  });

  document.getElementById('kpiEntradas').textContent = formatarMoeda(entradas);
  document.getElementById('kpiGastos').textContent = formatarMoeda(gastos);
  document.getElementById('kpiSaldo').textContent = formatarMoeda(entradas - gastos);

  if (!itens.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhuma movimentação registrada ainda.</td></tr>';
    return;
  }

  tbody.innerHTML = itens.map(i => `
    <tr>
      <td>${formatarData(i.data_referencia)}</td>
      <td><span class="role-badge ${i.tipo === 'entrada' ? 'atleta' : 'admin'}">${i.tipo}</span></td>
      <td><strong>${i.descricao}</strong></td>
      <td>${i.categoria || '-'}</td>
      <td class="${i.tipo === 'entrada' ? 'valor-entrada' : 'valor-gasto'}">
        ${i.tipo === 'entrada' ? '+' : '-'} ${formatarMoeda(i.valor)}
      </td>
      <td>
        ${i.comprovante_url
          ? `<a href="${i.comprovante_url}" target="_blank" rel="noopener" class="link-comp">Ver</a>`
          : '-'}
      </td>
    </tr>
  `).join('');
}

// --- 3. Treinos e Presença ---
async function carregarTreinos() {
  const treinos = await listarTreinosComPresencas();
  const container = document.getElementById('listaTreinos');

  if (!treinos.length) {
    window.exibirEstadoVazio(container, 'Nenhum treino agendado', 'Confira a agenda novamente mais tarde.');
    return;
  }

  container.innerHTML = treinos.map(t => {
    const presencas = t.presencas || [];
    const minha = presencas.find(p => p.user_id === perfilAtual.id);
    const confirmados = presencas.filter(p => p.status === 'confirmado' || p.status === 'presente').length;

    return `
      <div class="treino-card">
        <div class="treino-info">
          <h3>${formatarData(t.data_treino)} — ${t.horario || '20:00'}</h3>
          <p><strong>Local:</strong> ${t.local || 'Campo do CERET'}</p>
          ${t.observacao ? `<p class="muted">${t.observacao}</p>` : ''}
          <small class="confirm-count">${confirmados} atleta(s) confirmado(s)</small>
        </div>
        <div class="treino-actions">
          <button type="button"
            class="btn btn-sm ${minha?.status === 'confirmado' ? 'btn-primary' : 'btn-ghost'}"
            onclick="registrarPresenca('${t.id}', 'confirmado')">
            Vou
          </button>
          <button type="button"
            class="btn btn-sm ${minha?.status === 'ausente' ? 'btn-primary' : 'btn-ghost'}"
            onclick="registrarPresenca('${t.id}', 'ausente')">
            Não vou
          </button>
          <button type="button"
            class="btn btn-sm ${minha?.status === 'justificado' ? 'btn-primary' : 'btn-ghost'}"
            onclick="registrarPresenca('${t.id}', 'justificado')">
            Justificar
          </button>
        </div>
      </div>
    `;
  }).join('');
}

async function registrarPresenca(treinoId, status) {
  const res = await marcarMinhaPresenca(treinoId, status);
  if (!res.ok) {
    alert('Erro ao registrar presença: ' + res.error);
    return;
  }
  await carregarTreinos();
}

// --- 4. Mural de Mensagens ---
async function carregarMural() {
  const mensagens = await listarMensagens();
  const container = document.getElementById('listaMensagens');

  if (!mensagens.length) {
    window.exibirEstadoVazio(container, 'Nenhum aviso publicado', 'Os comunicados da diretoria aparecerão aqui.');
    return;
  }

  container.innerHTML = mensagens.map(m => `
    <div class="panel msg-card ${m.fixado ? 'fixada' : ''}">
      <div class="msg-head">
        <strong>${m.autor_nome}</strong>
        <span>${formatarData(m.criado_em)}</span>
      </div>
      ${m.titulo ? `<h3>${m.titulo}</h3>` : ''}
      <p>${m.conteudo}</p>
    </div>
  `).join('');
}



async function sair() {
  await fazerLogout();
  window.location.href = 'login.html';
}

window.addEventListener('DOMContentLoaded', async () => {
  perfilAtual = await obterMeuPerfil();
  const rolesPermitidos = ['atleta', 'membro', 'admin'];

  if (!perfilAtual || !rolesPermitidos.includes(perfilAtual.role)) {
    document.getElementById('accessDenied').classList.remove('hidden');
    return;
  }

  if (perfilAtual.role === 'admin') {
    document.getElementById('navAdmin').classList.remove('hidden');
  }

  document.getElementById('memberGreeting').textContent = `Bem-vindo(a), ${perfilAtual.apelido || perfilAtual.nome}!`;
  const badge = document.getElementById('memberBadge');
  badge.textContent = perfilAtual.role;
  badge.className = 'role-badge ' + perfilAtual.role;

  document.getElementById('membrosContent').classList.remove('hidden');

  await Promise.all([
    carregarLojaAtleta(),
    carregarTransparencia(),
    carregarTreinos(),
    carregarMural()
  ]);
});
