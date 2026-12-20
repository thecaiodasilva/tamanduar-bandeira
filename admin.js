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

    async function carregarPedidos() {
      const pedidos = await listarPedidos();
      const tbody = document.getElementById('tbodyPedidos');

      if (!pedidos.length) {
        tbody.innerHTML = '<tr><td colspan="4">Nenhum pedido registrado.</td></tr>';
        return;
      }

      tbody.innerHTML = pedidos.map(p => {
        const dataFmt = p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : '-';
        const totalFmt = `R$ ${Number(p.total || 0).toFixed(2).replace('.', ',')}`;
        const itens = (p.order_items || [])
          .map(i => `${i.quantidade}x ${i.products?.nome || 'Produto'}`)
          .join(', ') || '-';

        return `
          <tr>
            <td>${dataFmt}</td>
            <td><span class="role-badge ${p.status}">${p.status.replace('_', ' ')}</span></td>
            <td><strong>${totalFmt}</strong></td>
            <td>${itens}</td>
          </tr>
        `;
      }).join('');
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

      await Promise.all([carregarMembros(), carregarPedidos()]);
    });
  