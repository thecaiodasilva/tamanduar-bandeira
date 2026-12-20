    const alertBox = document.getElementById('alertBox');

    function mostrarAlerta(msg, tipo = 'error') {
      alertBox.textContent = msg;
      alertBox.className = 'alert ' + tipo;
    }

    function limparAlerta() {
      alertBox.className = 'alert';
      alertBox.textContent = '';
    }

    function trocarAba(aba) {
      limparAlerta();
      const isLogin = aba === 'login';
      document.getElementById('tabLogin').classList.toggle('active', isLogin);
      document.getElementById('tabCadastro').classList.toggle('active', !isLogin);
      document.getElementById('formLogin').classList.toggle('hidden', !isLogin);
      document.getElementById('formCadastro').classList.toggle('hidden', isLogin);
    }

    function exibirAreaLogada(perfil) {
      document.getElementById('authSection').classList.add('hidden');
      document.getElementById('loggedSection').classList.remove('hidden');

      document.getElementById('userGreeting').textContent = `Olá, ${perfil.nome}!`;
      const badge = document.getElementById('userBadge');
      badge.textContent = perfil.role;
      badge.className = 'role-badge ' + perfil.role;

      const statusMsg = document.getElementById('statusMsg');
      const btnAdmin = document.getElementById('btnAdmin');

      if (perfil.role === 'pendente') {
        statusMsg.textContent = 'Cadastro em análise pela diretoria. Assim que seu perfil for aprovado, você terá acesso completo de membro.';
        btnAdmin.classList.add('hidden');
      } else if (perfil.role === 'admin') {
        statusMsg.textContent = 'Você tem acesso de administrador para aprovar membros e acompanhar pedidos da loja.';
        btnAdmin.classList.remove('hidden');
      } else {
        statusMsg.textContent = 'Seu cadastro está aprovado! Você já pode acessar a área de membros e a loja do clube.';
        btnAdmin.classList.add('hidden');
      }
    }

    async function handleLogin(e) {
      e.preventDefault();
      limparAlerta();
      const email = document.getElementById('loginEmail').value.trim();
      const senha = document.getElementById('loginSenha').value;

      const res = await fazerLogin(email, senha);
      if (!res.ok) {
        mostrarAlerta('Erro ao entrar: ' + res.error, 'error');
        return;
      }
      if (res.perfil) {
        exibirAreaLogada(res.perfil);
      } else {
        mostrarAlerta('Login feito, mas seu perfil não foi encontrado no banco.', 'warning');
      }
    }

    async function handleCadastro(e) {
      e.preventDefault();
      limparAlerta();
      const nome = document.getElementById('cadNome').value.trim();
      const apelido = document.getElementById('cadApelido').value.trim();
      const telefone = document.getElementById('cadTelefone').value.trim();
      const email = document.getElementById('cadEmail').value.trim();
      const senha = document.getElementById('cadSenha').value;

      const res = await cadastrarMembro(nome, email, senha, telefone, apelido);
      if (!res.ok) {
        mostrarAlerta('Erro ao cadastrar: ' + res.error, 'error');
        return;
      }

      mostrarAlerta('Cadastro realizado! Verifique seu e-mail (se a confirmação estiver ativada) e faça login. Seu perfil entrará como pendente para aprovação.', 'success');
      trocarAba('login');
    }

    async function handleLogout() {
      await fazerLogout();
      document.getElementById('loggedSection').classList.add('hidden');
      document.getElementById('authSection').classList.remove('hidden');
      limparAlerta();
    }

    window.addEventListener('DOMContentLoaded', async () => {
      const perfil = await obterMeuPerfil();
      if (perfil) {
        exibirAreaLogada(perfil);
      }
    });
