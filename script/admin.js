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
const nomesCompradores = new Map();
const quantidadesItensPedidos = new Map();
const pedidosEmExclusao = new Set();

async function carregarPedidos() {
  const pedidos = await listarPedidos();
  const tbody = document.getElementById('tbodyPedidos');
  nomesCompradores.clear();
  quantidadesItensPedidos.clear();
  pedidos.forEach(p => {
    nomesCompradores.set(String(p.id), p.profiles?.nome || p.profiles?.apelido || 'Não identificado');
    quantidadesItensPedidos.set(String(p.id), (p.order_items || []).length);
  });

  if (!pedidos.length) {
    tbody.innerHTML = '<tr><td colspan="7">Nenhum pedido registrado.</td></tr>';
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
        <td><button type="button" class="btn btn-light btn-sm" onclick="excluirPedidoAdmin('${p.id}')">Excluir</button></td>
      </tr>
    `;
  }).join('');
}

let feedbackTimer;
function avisarAdmin(mensagem) {
  const aviso = document.getElementById('toast');
  aviso.textContent = mensagem;
  aviso.classList.add('show');
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => aviso.classList.remove('show'), 6500);
}

async function excluirPedidoAdmin(id) {
  if (pedidosEmExclusao.has(String(id))) return;
  const comprador = nomesCompradores.get(String(id)) || 'Não identificado';
  if (!confirm(`Excluir definitivamente o pedido ${id} de ${comprador}? Esta ação não estorna pagamentos.`)) return;
  pedidosEmExclusao.add(String(id));
  let itensExcluidos = false;
  try {
    const itens = await supabaseClient.from('order_items').delete().eq('order_id', id).select('id');
    if (itens.error) throw itens.error;
    itensExcluidos = (itens.data || []).length > 0;
    if ((itens.data || []).length < (quantidadesItensPedidos.get(String(id)) || 0)) {
      throw new Error('O banco não removeu todos os itens. Verifique as permissões antes de continuar.');
    }
    const pedido = await supabaseClient.from('orders').delete().eq('id', id).select('id');
    if (pedido.error) throw pedido.error;
    if (!pedido.data?.length) throw new Error('O pedido não foi removido. Verifique as permissões no banco.');
    avisarAdmin('Pedido excluído.');
  } catch (erro) {
    const detalhe = erro.code === '42501'
      ? 'O banco recusou a exclusão. Solicite ao responsável pelo projeto a revisão das permissões.'
      : (erro.message || 'Não foi possível excluir o pedido.');
    avisarAdmin(detalhe + (itensExcluidos ? ' Os itens já foram removidos; confira o pedido.' : ''));
  } finally {
    pedidosEmExclusao.delete(String(id));
    await carregarPedidos();
  }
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
const produtosAdminCache = new Map();
let produtoEmEdicao = null;

function lojasDoProduto(produto) {
  return produto.lojas || [produto.apenas_membros ? 'atleta' : 'publica'];
}

async function carregarAdmProdutos() {
  const produtos = await listarTodosProdutosAdmin();
  produtosAdminCache.clear();
  produtos.forEach(p => produtosAdminCache.set(String(p.id), p));
  const tbody = document.getElementById('tbodyAdmProdutos');

  if (!produtos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum produto cadastrado.</td></tr>';
    return;
  }

  tbody.innerHTML = produtos.map(p => `
    <tr>
      <td><strong>${p.nome}</strong></td>
      <td>${lojasDoProduto(p).map(loja => loja === 'publica' ? 'Oficial' : 'Atletas').join(' e ')}</td>
      <td><strong>${formatarMoeda(p.preco)}</strong></td>
      <td><span class="role-badge ${p.ativo ? 'atleta' : 'apoiador'}">${p.ativo ? 'Ativo' : 'Pausado'}</span></td>
      <td>
        <button type="button" class="btn btn-ghost btn-sm" onclick="editarProdutoAdmin('${p.id}')">Editar</button>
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
  const lojas = [...document.querySelectorAll('#prodLoja input:checked')].map(input => input.value);
  if (!lojas.length) {
    avisarAdmin('Selecione pelo menos uma loja.');
    return;
  }
  const dados = {
    nome: document.getElementById('prodNome').value,
    preco: document.getElementById('prodPreco').value,
    lojas,
    apenas_membros: !lojas.includes('publica') && lojas.includes('atleta'),
    descricao: document.getElementById('prodDescricao').value,
    imagem_url: document.getElementById('prodImagem').value
  };
  const botao = document.getElementById('salvarProdutoBtn');
  botao.disabled = true;
  try {
    let res;
    if (produtoEmEdicao) {
      const { data, error } = await supabaseClient.from('products').update({
        nome: dados.nome.trim(), preco: Number(dados.preco),
        descricao: dados.descricao.trim() || null, imagem_url: dados.imagem_url.trim() || null,
        lojas: dados.lojas, apenas_membros: dados.apenas_membros
      }).eq('id', produtoEmEdicao).select('id');
      res = { ok: !error && !!data?.length, error: error?.message || 'Produto não atualizado.' };
    } else {
      res = await criarProdutoAdmin(dados);
    }
    if (!res.ok) throw new Error(res.error);
    cancelarEdicaoProduto();
    avisarAdmin('Produto salvo.');
    await carregarAdmProdutos();
  } catch (erro) {
    avisarAdmin('Erro ao salvar produto: ' + erro.message);
  } finally {
    botao.disabled = false;
  }
}

function editarProdutoAdmin(id) {
  const p = produtosAdminCache.get(String(id));
  if (!p) return;
  produtoEmEdicao = String(id);
  document.getElementById('prodNome').value = p.nome || '';
  document.getElementById('prodPreco').value = p.preco;
  document.getElementById('prodDescricao').value = p.descricao || '';
  document.getElementById('prodImagem').value = p.imagem_url || '';
  document.querySelectorAll('#prodLoja input').forEach(input => {
    input.checked = lojasDoProduto(p).includes(input.value);
  });
  document.getElementById('salvarProdutoBtn').textContent = 'Salvar alterações';
  document.getElementById('cancelarEdicaoProduto').hidden = false;
  document.getElementById('cancelarEdicaoProduto').classList.remove('hidden');
  document.getElementById('prodNome').focus();
}

function cancelarEdicaoProduto() {
  produtoEmEdicao = null;
  document.getElementById('formProduto').reset();
  document.getElementById('salvarProdutoBtn').textContent = 'Cadastrar produto';
  document.getElementById('cancelarEdicaoProduto').hidden = true;
  document.getElementById('cancelarEdicaoProduto').classList.add('hidden');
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

// Importação de lançamentos pela primeira aba da planilha.
let linhasImportacao = [];
let leituraImportacao = 0;

function baixarModeloTransparencia() {
  const csv = 'data,tipo,valor,categoria,descricao,comprovante_url\n2027-01-15,entrada,150.00,Mensalidade,Contribuição do clube,\n';
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modelo-transparencia.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function valorPlanilha(valor) {
  if (typeof valor === 'number') return valor;
  let texto = String(valor ?? '').trim().replace(/R\$|\s/g, '');
  if (texto.includes(',') && texto.includes('.')) {
    texto = texto.lastIndexOf(',') > texto.lastIndexOf('.')
      ? texto.replace(/\./g, '').replace(',', '.')
      : texto.replace(/,/g, '');
  } else {
    texto = texto.replace(',', '.');
  }
  return /^\d+(?:\.\d+)?$/.test(texto) ? Number(texto) : NaN;
}

function dataPlanilha(valor) {
  let ano, mes, dia;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    ano = valor.getFullYear(); mes = valor.getMonth() + 1; dia = valor.getDate();
  } else if (typeof valor === 'number') {
    const data = XLSX.SSF.parse_date_code(valor);
    if (!data) return null;
    ano = data.y; mes = data.m; dia = data.d;
  } else {
    const texto = String(valor ?? '').trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto);
    if (iso) [, ano, mes, dia] = iso;
    else if (br) [, dia, mes, ano] = br;
    else return null;
  }
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
  if (data.getFullYear() !== Number(ano) || data.getMonth() + 1 !== Number(mes) || data.getDate() !== Number(dia)) return null;
  return String(ano).padStart(4, '0') + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
}

async function lerPlanilhaTransparencia() {
  const input = document.getElementById('arquivoTransparencia');
  const resumo = document.getElementById('resumoImportacao');
  const confirmar = document.getElementById('confirmarImportacao');
  const leitura = ++leituraImportacao;
  linhasImportacao = [];
  confirmar.disabled = true;
  resumo.textContent = '';
  const arquivo = input.files[0];
  if (!arquivo) return;
  try {
    if (typeof XLSX === 'undefined') throw new Error('Não foi possível carregar o leitor de planilhas.');
    if (!/\.(csv|xlsx)$/i.test(arquivo.name)) throw new Error('Selecione um arquivo CSV ou XLSX.');
    resumo.textContent = 'Lendo planilha...';
    const livro = XLSX.read(await arquivo.arrayBuffer(), { type: 'array', cellDates: true, raw: true });
    if (leitura !== leituraImportacao) return;
    const aba = livro.Sheets[livro.SheetNames[0]];
    if (!aba) throw new Error('A planilha está vazia.');
    const linhas = XLSX.utils.sheet_to_json(aba, { header: 1, defval: '', blankrows: true });
    const cabecalho = (linhas.shift() || []).map(v => String(v).replace(/^\ufeff/, '').trim().toLowerCase());
    const obrigatorias = ['data', 'tipo', 'valor', 'descricao'];
    if (obrigatorias.some(c => !cabecalho.includes(c))) throw new Error('Faltam colunas obrigatórias. Use o modelo CSV.');
    const registros = [];
    const erros = [];
    let encontradas = 0;
    linhas.forEach((linha, indice) => {
      if (linha.every(v => String(v ?? '').trim() === '')) return;
      encontradas++;
      const campo = nome => {
        const pos = cabecalho.indexOf(nome);
        return pos < 0 ? '' : linha[pos] ?? '';
      };
      const tipo = String(campo('tipo')).trim().toLowerCase();
      const valor = valorPlanilha(campo('valor'));
      const data = dataPlanilha(campo('data'));
      const descricao = String(campo('descricao')).trim();
      if (!['entrada', 'gasto'].includes(tipo) || !Number.isFinite(valor) || valor < 0.01 || !data || !descricao) {
        erros.push(indice + 2);
        return;
      }
      registros.push({
        data_referencia: data, tipo, valor: Number(valor.toFixed(2)), descricao,
        categoria: String(campo('categoria')).trim() || null,
        comprovante_url: String(campo('comprovante_url')).trim() || null
      });
    });
    if (erros.length) {
      resumo.textContent = `${encontradas} linhas encontradas. Corrija as linhas ${erros.slice(0, 8).join(', ')}${erros.length > 8 ? ' e outras' : ''} antes de importar.`;
      return;
    }
    linhasImportacao = registros;
    resumo.textContent = `${registros.length} linha(s) válida(s) para importação.`;
    confirmar.disabled = !registros.length;
  } catch (erro) {
    if (leitura === leituraImportacao) resumo.textContent = erro.message || 'Falha ao ler a planilha.';
  }
}

async function confirmarImportacaoTransparencia() {
  if (!linhasImportacao.length) return;
  const confirmar = document.getElementById('confirmarImportacao');
  const input = document.getElementById('arquivoTransparencia');
  const resumo = document.getElementById('resumoImportacao');
  confirmar.disabled = true;
  input.disabled = true;
  try {
    const { error } = await supabaseClient.from('transparencia').insert(linhasImportacao);
    if (error) throw error;
    const total = linhasImportacao.length;
    linhasImportacao = [];
    input.value = '';
    resumo.textContent = `${total} lançamento(s) importado(s).`;
    avisarAdmin('Importação concluída.');
    await carregarAdmTransparencia();
  } catch (erro) {
    resumo.textContent = 'Erro ao importar: ' + (erro.message || 'Falha no banco de dados.');
    confirmar.disabled = !linhasImportacao.length;
  } finally {
    input.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('arquivoTransparencia').addEventListener('change', lerPlanilhaTransparencia);
  document.getElementById('confirmarImportacao').addEventListener('click', confirmarImportacaoTransparencia);
  document.getElementById('cancelarEdicaoProduto').addEventListener('click', cancelarEdicaoProduto);
});
