// =========================================================================
// CONFIGURAÇÃO DO SUPABASE - TAMANDUÁ-BANDEIRA RUGBY
// =========================================================================
// Substitua pelos valores do seu painel do Supabase:
// 1. SUPABASE_URL: Menu Project Settings -> Data API -> Project URL
// 2. SUPABASE_PUBLISHABLE_KEY: Menu Project Settings -> API Keys -> Publishable key (sb_publishable_...)

const SUPABASE_URL = 'https://xpuybjzmxdcugplxnrgq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhwdXlianpteGRjdWdwbHhucmdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3MDg5MDcsImV4cCI6MjExMzI4NDkwN30.sCrWyXSC_XBpSodkl31U51Li2Ed2CaVb2xyHgaOZJqk';

// Inicializa o cliente Supabase (requer o script CDN no HTML)
// <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'tamandua_auth_token'
  }
});
// =========================================================================
// 1. AUTENTICAÇÃO (CADASTRO, LOGIN, LOGOUT E PERFIL)
// =========================================================================

// Cadastrar novo membro (o Trigger no banco cria o perfil como 'pendente')
async function cadastrarMembro(nome, email, senha, telefone = '', apelido = '') {
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password: senha,
    options: {
      data: { nome } // usado pelo trigger handle_new_user()
    }
  });

  if (error) {
    console.error('Erro ao cadastrar:', error.message);
    return { ok: false, error: error.message };
  }

  
  // Atualiza telefone e apelido somente se o usuário já tiver sessão ativa
if (data.session && data.user && (telefone || apelido)) {
  await supabaseClient
    .from('profiles')
    .update({ telefone, apelido })
    .eq('id', data.user.id);
}

  return { ok: true, user: data.user };
}

// Login
async function fazerLogin(email, senha) {
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: senha
  });

  if (error) {
    console.error('Erro ao entrar:', error.message);
    return { ok: false, error: error.message };
  }

  const perfil = await obterMeuPerfil();
  return { ok: true, user: data.user, perfil };
}

// Logout
async function fazerLogout() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) console.error('Erro ao sair:', error.message);
  return !error;
}

// Obtém o usuário logado e seu perfil (incluindo role: 'pendente' | 'membro' | 'admin')
async function obterMeuPerfil() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return null;

  const { data: perfil, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error('Erro ao buscar perfil:', error.message);
    return null;
  }

  return perfil;
}

// =========================================================================
// 2. ADMINISTRAÇÃO E APROVAÇÃO DE MEMBROS (Apenas role = 'admin')
// =========================================================================

// Lista todos os perfis (pendentes, membros e admins)
async function listarMembros() {
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .order('criado_em', { ascending: false });

  if (error) {
    console.error('Erro ao listar membros:', error.message);
    return [];
  }
  return data;
}

// Aprova um membro pendente (muda role para 'membro' ou 'admin')
async function alterarPerfilMembro(userId, novoRole) {
  const { data, error } = await supabaseClient
    .from('profiles')
    .update({ role: novoRole })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Erro ao alterar perfil:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true, perfil: data };
}

// =========================================================================
// 3. LOJA (PRODUTOS E CARRINHO LOCAL)
// =========================================================================

// Busca produtos ativos (leitura pública)
async function listarProdutos() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .eq('ativo', true)
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao carregar produtos:', error.message);
    return [];
  }
  return data;
}

// Gerenciamento simples do carrinho no localStorage
const CART_KEY = 'tamandua_carrinho';

function obterCarrinho() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function adicionarAoCarrinho(produto, quantidade = 1) {
  const carrinho = obterCarrinho();
  const existente = carrinho.find(item => item.product_id === produto.id);

  if (existente) {
    existente.quantidade += quantidade;
  } else {
    carrinho.push({
      product_id: produto.id,
      nome: produto.nome,
      preco: Number(produto.preco),
      quantidade
    });
  }

  localStorage.setItem(CART_KEY, JSON.stringify(carrinho));
  return carrinho;
}

function limparCarrinho() {
  localStorage.removeItem(CART_KEY);
}

// =========================================================================
// 4. PEDIDOS (MEMBROS E ADMIN)
// =========================================================================

// Cria um pedido com os itens do carrinho (para depois integrar com Mercado Pago)
async function criarPedido(carrinho) {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return { ok: false, error: 'Faça login para finalizar o pedido.' };
  if (!carrinho.length) return { ok: false, error: 'Carrinho vazio.' };

  const total = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0);

  // 1. Cria o pedido em 'orders'
  const { data: pedido, error: errPedido } = await supabaseClient
    .from('orders')
    .insert({
      user_id: user.id,
      status: 'aguardando_pagamento',
      total: Number(total.toFixed(2))
    })
    .select()
    .single();

  if (errPedido) {
    console.error('Erro ao criar pedido:', errPedido.message);
    return { ok: false, error: errPedido.message };
  }

  // 2. Insere os itens em 'order_items'
  const itensParaInserir = carrinho.map(item => ({
    order_id: pedido.id,
    product_id: item.product_id,
    quantidade: item.quantidade,
    preco_unitario: item.preco
  }));

  const { error: errItens } = await supabaseClient
    .from('order_items')
    .insert(itensParaInserir);

  if (errItens) {
    console.error('Erro ao inserir itens do pedido:', errItens.message);
    return { ok: false, error: errItens.message };
  }

  limparCarrinho();
  return { ok: true, pedido };
}

// Lista pedidos (membro vê os próprios; admin vê todos)
async function listarPedidos() {
  const { data, error } = await supabaseClient
    .from('orders')
    .select('*, profiles(nome, apelido, email), order_items(*, products(nome))')
    .order('criado_em', { ascending: false });

  if (error) {
    console.error('Erro ao listar pedidos:', error.message);
    return [];
  }
  return data;
}
// =========================================================================
// 5. ÁREA DE MEMBROS (LOJA ATLETA, TRANSPARÊNCIA, TREINOS E MURAL)
// =========================================================================

// Lista produtos separando loja pública (false) da lojinha de atletas (true)
async function listarProdutosPorTipo(apenasMembros = false) {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .eq('ativo', true)
    .contains('lojas', [apenasMembros ? 'atleta' : 'publica'])
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao carregar produtos:', error.message);
    return [];
  }
  return data;
}

// --- Transparência Financeira ---
async function listarTransparencia() {
  const { data, error } = await supabaseClient
    .from('transparencia')
    .select('*')
    .order('data_referencia', { ascending: false });

  if (error) {
    console.error('Erro ao carregar transparência:', error.message);
    return [];
  }
  return data;
}

// --- Treinos e Presenças ---
async function listarTreinosComPresencas() {
  const { data, error } = await supabaseClient
    .from('treinos')
    .select('*, presencas(*)')
    .order('data_treino', { ascending: false });

  if (error) {
    console.error('Erro ao carregar treinos:', error.message);
    return [];
  }
  return data;
}

async function marcarMinhaPresenca(treinoId, status) {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return { ok: false, error: 'Faça login primeiro.' };

  const { error } = await supabaseClient
    .from('presencas')
    .upsert(
      { treino_id: treinoId, user_id: user.id, status, atualizado_em: new Date().toISOString() },
      { onConflict: 'treino_id,user_id' }
    );

  if (error) {
    console.error('Erro ao marcar presença:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

// --- Mural de Mensagens ---
async function listarMensagens() {
  const { data, error } = await supabaseClient
    .from('mensagens')
    .select('*')
    .order('fixado', { ascending: false })
    .order('criado_em', { ascending: false });

  if (error) {
    console.error('Erro ao carregar mensagens:', error.message);
    return [];
  }
  return data;
}

async function enviarMensagem(titulo, conteudo) {
  const perfil = await obterMeuPerfil();
  if (!perfil) return { ok: false, error: 'Faça login primeiro.' };

  const { error } = await supabaseClient
    .from('mensagens')
    .insert({
      user_id: perfil.id,
      autor_nome: perfil.apelido || perfil.nome || 'Atleta',
      titulo: titulo.trim() || null,
      conteudo: conteudo.trim()
    });

  if (error) {
    console.error('Erro ao enviar mensagem:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
// =========================================================================
// 6. FUNÇÕES DE GESTÃO DO PAINEL ADMIN
// =========================================================================

// Atualiza status de um pedido
async function atualizarStatusPedido(orderId, novoStatus) {
  const { error } = await supabaseClient
    .from('orders')
    .update({ status: novoStatus })
    .eq('id', orderId);

  if (error) {
    console.error('Erro ao atualizar pedido:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

// Lançar nova entrada ou gasto na transparência
async function criarTransparencia(dados) {
  const { error } = await supabaseClient
    .from('transparencia')
    .insert({
      tipo: dados.tipo,
      descricao: dados.descricao.trim(),
      categoria: dados.categoria.trim() || null,
      valor: Number(dados.valor),
      data_referencia: dados.data_referencia,
      comprovante_url: dados.comprovante_url.trim() || null
    });

  if (error) {
    console.error('Erro ao salvar lançamento:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function excluirTransparencia(id) {
  const { error } = await supabaseClient
    .from('transparencia')
    .delete()
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// Criar e excluir treinos
async function criarTreino(dados) {
  const { error } = await supabaseClient
    .from('treinos')
    .insert({
      data_treino: dados.data_treino,
      horario: dados.horario.trim() || '20:00',
      local: dados.local.trim() || 'Campo do CERET',
      observacao: dados.observacao.trim() || null
    });

  if (error) {
    console.error('Erro ao criar treino:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function excluirTreino(id) {
  const { error } = await supabaseClient
    .from('treinos')
    .delete()
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
async function excluirMensagem(id) {
  const { error } = await supabaseClient
    .from('mensagens')
    .delete()
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

async function enviarAvisoAdmin(titulo, conteudo, fixado = false) {
  const perfil = await obterMeuPerfil();
  if (!perfil) return { ok: false, error: 'Faça login primeiro.' };

  const { error } = await supabaseClient
    .from('mensagens')
    .insert({
      user_id: perfil.id,
      autor_nome: perfil.apelido || perfil.nome || 'Diretoria',
      titulo: titulo.trim() || null,
      conteudo: conteudo.trim(),
      fixado: Boolean(fixado)
    });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// =========================================================================
// 8. MEUS PEDIDOS (APOIADOR / ATLETA)
// =========================================================================

async function listarMeusPedidos() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabaseClient
    .from('orders')
    .select(`
      id,
      status,
      total,
      criado_em,
      order_items (
        quantidade,
        preco_unitario,
        products ( nome )
      )
    `)
    .eq('user_id', user.id)
    .order('criado_em', { ascending: false });

  if (error) {
    console.error('Erro ao carregar meus pedidos:', error.message);
    return [];
  }
  return data || [];
}
// =========================================================================
// 7. GESTÃO DE PRODUTOS (ADMIN)
// =========================================================================

async function listarTodosProdutosAdmin() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao listar produtos:', error.message);
    return [];
  }
  return data || [];
}

async function criarProdutoAdmin(dados) {
  const { error } = await supabaseClient
    .from('products')
    .insert({
      nome: dados.nome.trim(),
      descricao: dados.descricao.trim() || null,
      preco: Number(dados.preco),
      apenas_membros: Boolean(dados.apenas_membros),
      lojas: dados.lojas,
      imagem_url: dados.imagem_url.trim() || null,
      ativo: true
    });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

async function alternarAtivoProduto(id, ativo) {
  const { error } = await supabaseClient
    .from('products')
    .update({ ativo })
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

async function excluirProdutoAdmin(id) {
  const { error } = await supabaseClient
    .from('products')
    .delete()
    .eq('id', id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// =========================================================================
// 9. CHECKOUT MERCADO PAGO
// =========================================================================

async function iniciarPagamentoMercadoPago(orderId) {
  const { data, error } = await supabaseClient.functions.invoke('criar-pagamento', {
    body: { order_id: orderId }
  });

  if (error || !data?.init_point) {
    console.error('Erro ao gerar pagamento:', error || data);
    return { ok: false, error: error?.message || data?.error || 'Falha ao iniciar pagamento.' };
  }

  return { ok: true, url: data.init_point };
}
