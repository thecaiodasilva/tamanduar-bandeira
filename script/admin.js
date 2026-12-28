function formatarMoeda(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

function formatarData(dataStr) {
  if (!dataStr) return '-';
  const partes = dataStr.split('T')[0].split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : dataStr;
}

function trocarAbaAdmin(aba) {
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === aba);
  });
  document.querySelectorAll('.adm-section').forEach(sec => {
    sec.classList.toggle('hidden', sec.id !== `adm-${aba}`);
  });
}

// --- 1. Membros ---
async function carregarMembros() {
  const membros = await listarMembros();
  const tbody = document.getElementById('tbodyMembros');

  if (!membros.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum usuário encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = membros.map(m => {
    const acoes = [];
    if (m.role === 'apoiador' || m.role === 'pendente') {
      acoes.push(`<button type="button" class="btn btn-approve btn-sm" onclick="mudarRole('${m.id}', 'atleta')">Tornar Atleta</button>`);
    }
    if (m.role === 'atleta' || m.role === 'membro') {
      acoes.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="mudarRole('${m.id}', 'admin')">Tornar Admin</button>`);
      acoes.push(`<button type="button" class="btn btn-light btn-sm" onclick="mudarRole('${m.id}', 'apoiador')">Voltar p/ Apoiador</button>`);
    }
    if (m.role === 'admin') {
      acoes.push(`<span style="color:var(--bege);font-size:0.8rem;font-weight:600;">Administrador</span>`);
    }

    return `
      <tr>
        <td><strong>${m.nome || '-'}</strong>${m.apelido ? ` (${m.apelido})` : ''}</td>
        <td>${m.email || '-'}</td>
        <td>${m.telefone || '-'}</td>
        <td><span class="role-badge ${m.role}">${m.role}</span></td>
        <td>${acoes.join(' ')}</td>
      </tr>
    `;
  }).join('');
}

async function mudarRole(userId, novoRole) {
  const res = await alterarPerfilMembro(userId, novoRole);
  if (!res.ok) {
    alert('Erro ao atualizar perfil: ' + res.error);
    return;
  }
  await carregarMembros();
}

// --- 2. Pedidos ---
async function carregarPedidos() {
  const pedidos = await listarPedidos();
  const tbody = document.getElementById('tbodyPedidos');

  if (!pedidos.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum pedido registrado.</td></tr>';
    return;
  }

  const opcoes = [
    ['aguardando_pagamento', 'Aguardando pagamento'],
    ['pago', 'Pago'],
    ['em_producao', 'Em produção'],
    ['entregue', 'Entregue'],
    ['cancelado', 'Cancelado']
  ];

  tbody.innerHTML = pedidos.map(p => {
    const itens = (p.order_items || [])
      .map(i => `${i.quantidade}x ${i.products?.nome || 'Produto'}`)
      .join(', ') || '-';

    const clienteNome = p.profiles?.nome || p.profiles?.apelido || 'Não identificado';
    const clienteEmail = p.profiles?.email
      ? `<br><small style="color:var(--cinza);">${p.profiles.email}</small>`
      : '';

    return `
      <tr>
        <td>${formatarData(p.criado_em)}</td>
        <td><strong>${clienteNome}</strong>${clienteEmail}</td>
        <td><span class="role-badge ${p.status}">${p.status.replace('_', ' ')}</span></td>
        <td><strong>${formatarMoeda(p.total)}</strong></td>
        <td>${itens}</td>
        <td>
          <select class="status-select" onchange="mudarStatusPedido('${p.id}', this.value)">
            ${opcoes.map(([val, label]) =>
              `<option value="${val}" ${p.status === val ? 'selected' : ''}>${label}</option>`
            ).join('')}
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

async function mudarStatusPedido(orderId, novoStatus) {
  const res = await atualizarStatusPedido(orderId, novoStatus);
  if (!res.ok) {
    alert('Erro ao atualizar status do pedido: ' + res.error);
    return;
  }
  await carregarPedidos();
}

// --- 3. Transparência ---
async function carregarAdmTransparencia() {
  const itens = await listarTransparencia();
  const tbody = document.getElementById('tbodyAdmTransparencia');

  if (!itens.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum lançamento registrado.</td></tr>';
    return;
  }

  tbody.innerHTML = itens.map(i => `
    <tr>
      <td>${formatarData(i.data_referencia)}</td>
      <td><span class="role-badge ${i.tipo === 'entrada' ? 'atleta' : 'admin'}">${i.tipo}</span></td>
      <td><strong>${i.descricao}</strong></td>
      <td>${i.categoria || '-'}</td>
      <td><strong>${formatarMoeda(i.valor)}</strong></td>
      <td>
        <button type="button" class="btn btn-light btn-sm" onclick="removerTransparencia('${i.id}')">Excluir</button>
      </td>
    </tr>
  `).join('');
}

async function handleSalvarTransparencia(e) {
  e.preventDefault();
  const res = await criarTransparencia({
    tipo: document.getElementById('trTipo').value,
    data_referencia: document.getElementById('trData').value,
    valor: document.getElementById('trValor').value,
    categoria: document.getElementById('trCategoria').value,
    descricao: document.getElementById('trDescricao').value,
    comprovante_url: document.getElementById('trComprovante').value
  });

  if (!res.ok) {
    alert('Erro ao salvar lançamento: ' + res.error);
    return;
  }
  document.getElementById('formTransparencia').reset();
  document.getElementById('trData').value = new Date().toISOString().split('T')[0];
  await carregarAdmTransparencia();
}

async function removerTransparencia(id) {
  if (!confirm('Deseja realmente excluir este lançamento?')) return;
  const res = await excluirTransparencia(id);
  if (!res.ok) {
    alert('Erro ao excluir: ' + res.error);
    return;
  }
  await carregarAdmTransparencia();
}

// --- 4. Treinos ---
async function carregarAdmTreinos() {
  const treinos = await listarTreinosComPresencas();
  const tbody = document.getElementById('tbodyAdmTreinos');

  if (!treinos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum treino agendado.</td></tr>';
    return;
  }

  tbody.innerHTML = treinos.map(t => {
    const confirmados = (t.presencas || []).filter(p => p.status === 'confirmado' || p.status === 'presente').length;
    return `
      <tr>
        <td>${formatarData(t.data_treino)}</td>
        <td>${t.horario || '20:00'}</td>
        <td>${t.local || 'Campo do CERET'}</td>
        <td><strong>${confirmados}</strong></td>
        <td>
          <button type="button" class="btn btn-light btn-sm" onclick="removerTreino('${t.id}')">Excluir</button>
        </td>
      </tr>
    `;
  }).join('');
}

async function handleCriarTreino(e) {
  e.preventDefault();
  const res = await criarTreino({
    data_treino: document.getElementById('trnData').value,
    horario: document.getElementById('trnHorario').value,
    local: document.getElementById('trnLocal').value,
    observacao: document.getElementById('trnObs').value
  });

  if (!res.ok) {
    alert('Erro ao agendar treino: ' + res.error);
    return;
  }
  document.getElementById('formTreino').reset();
  document.getElementById('trnHorario').value = '20:00';
  document.getElementById('trnLocal').value = 'Campo do CERET';
  await carregarAdmTreinos();
}

async function removerTreino(id) {
  if (!confirm('Deseja realmente excluir este treino?')) return;
  const res = await excluirTreino(id);
  if (!res.ok) {
    alert('Erro ao excluir treino: ' + res.error);
    return;
  }
  await carregarAdmTreinos();
}

async function sair() {
  await fazerLogout();
  window.location.href = 'login.html';
}

window.addEventListener('DOMContentLoaded', async () => {
  const perfil = await obterMeuPerfil();
  if (!perfil || perfil.role !== 'admin') {
    document.getElementById('accessDenied').classList.remove('hidden');
    return;
  }

  document.getElementById('adminName').textContent = `Logado como: ${perfil.nome}`;
  document.getElementById('adminContent').classList.remove('hidden');
  document.getElementById('trData').value = new Date().toISOString().split('T')[0];

  await Promise.all([
    carregarMembros(),
    carregarPedidos(),
    carregarAdmTransparencia(),
    carregarAdmTreinos(),
    carregarAdmAvisos(),
    carregarAdmProdutos()
  ]);
});
// --- 5. Avisos / Mural ---
async function carregarAdmAvisos() {
  const avisos = await listarMensagens();
  const tbody = document.getElementById('tbodyAdmAvisos');

  if (!avisos.length) {
    tbody.innerHTML = '<tr><td colspan="4">Nenhum aviso publicado.</td></tr>';
    return;
  }

  tbody.innerHTML = avisos.map(a => `
    <tr>
      <td>${formatarData(a.criado_em)}</td>
      <td><strong>${a.titulo || '(Sem título)'}</strong><br><small style="color:var(--marrom);">${a.conteudo}</small></td>
      <td>${a.fixado ? 'Sim' : 'Não'}</td>
      <td>
        <button type="button" class="btn btn-light btn-sm" onclick="removerAviso('${a.id}')">Excluir</button>
      </td>
    </tr>
  `).join('');
}

async function handlePublicarAviso(e) {
  e.preventDefault();
  const res = await enviarAvisoAdmin(
    document.getElementById('avisoTitulo').value,
    document.getElementById('avisoConteudo').value,
    document.getElementById('avisoFixado').checked
  );

  if (!res.ok) {
    alert('Erro ao publicar aviso: ' + res.error);
    return;
  }
  document.getElementById('formAviso').reset();
  await carregarAdmAvisos();
}

async function removerAviso(id) {
  if (!confirm('Deseja realmente excluir este aviso?')) return;
  const res = await excluirMensagem(id);
  if (!res.ok) {
    alert('Erro ao excluir aviso: ' + res.error);
    return;
  }
  await carregarAdmAvisos();
}

// --- 6. Produtos das Lojas ---
async function carregarAdmProdutos() {
  const produtos = await listarTodosProdutosAdmin();
  const tbody = document.getElementById('tbodyAdmProdutos');

  if (!produtos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum produto cadastrado.</td></tr>';
    return;
  }

  tbody.innerHTML = produtos.map(p => `
    <tr>
      <td><strong>${p.nome}</strong></td>
      <td>${p.apenas_membros ? 'Atletas' : 'Pública'}</td>
      <td><strong>${formatarMoeda(p.preco)}</strong></td>
      <td><span class="role-badge ${p.ativo ? 'atleta' : 'apoiador'}">${p.ativo ? 'Ativo' : 'Pausado'}</span></td>
      <td>
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleProduto('${p.id}', ${!p.ativo})">
          ${p.ativo ? 'Pausar' : 'Ativar'}
        </button>
        <button type="button" class="btn btn-light btn-sm" onclick="removerProduto('${p.id}')">Excluir</button>
      </td>
    </tr>
  `).join('');
}

async function handleSalvarProduto(e) {
  e.preventDefault();
  const res = await criarProdutoAdmin({
    nome: document.getElementById('prodNome').value,
    preco: document.getElementById('prodPreco').value,
    apenas_membros: document.getElementById('prodLoja').value === 'true',
    descricao: document.getElementById('prodDescricao').value,
    imagem_url: document.getElementById('prodImagem').value
  });

  if (!res.ok) {
    alert('Erro ao cadastrar produto: ' + res.error);
    return;
  }
  document.getElementById('formProduto').reset();
  await carregarAdmProdutos();
}

async function toggleProduto(id, novoAtivo) {
  const res = await alternarAtivoProduto(id, novoAtivo);
  if (!res.ok) {
    alert('Erro ao atualizar produto: ' + res.error);
    return;
  }
  await carregarAdmProdutos();
}

async function removerProduto(id) {
  if (!confirm('Deseja realmente excluir este produto?')) return;
  const res = await excluirProdutoAdmin(id);
  if (!res.ok) {
    alert('Erro ao excluir produto: ' + res.error);
    return;
  }
  await carregarAdmProdutos();
}
