/* ================= DETALHES DOS EVENTOS ================= */
(function () {
  'use strict';

  var evTitulo = document.getElementById('ev-titulo');
  if (!evTitulo) return;

  var EVENTOS = {
    'portas-abertas': {
      data: '05 de Abril · 10h00',
      titulo: 'Dia de Portas Abertas',
      resumo: 'Venha conhecer o clube, assistir a um treino aberto e experimentar o rugby.',
      local: 'Campo Municipal — Setor B',
      entrada: 'Entrada gratuita',
      dicas: 'Use roupas leves, tênis ou chuteira e traga garrafa de água.',
      descricao: [
        'O Dia de Portas Abertas é a melhor oportunidade para conhecer o Tamanduás-Bandeira de perto, conversar com atletas e comissão técnica e dar os primeiros passos no rugby.',
        'Não é necessário ter experiência prévia nem equipamento específico. Nossa equipe vai conduzir dinâmicas introdutórias para todos os níveis e idades.',
        'Ao final do treino haverá um momento de integração com lanche coletivo.'
      ]
    },
    'jantar-confraternizacao': {
      data: '18 de Abril · 20h00',
      titulo: 'Jantar de Confraternização',
      resumo: 'Jantar anual reunindo atletas, comissão técnica, famílias e torcedores.',
      local: 'Sede do Touros RC',
      entrada: 'Ingressos na secretaria',
      dicas: 'Confirme sua presença com antecedência para reserva de mesa.',
      descricao: [
        'Nosso jantar anual é o momento de celebrar as conquistas da temporada, homenagear quem faz o clube acontecer e fortalecer os laços da nossa comunidade.',
        'O evento contará com jantar completo, música e apresentação dos planos do clube para o restante do ano.'
      ]
    },
    'festival-juvenil': {
      data: '17 de Maio · 09h00',
      titulo: 'Festival de Rugby Juvenil',
      resumo: 'Encontro de escolas e clubes da região com equipes sub-14 e sub-16.',
      local: 'Campo Municipal — Setor A',
      entrada: 'Entrada gratuita',
      dicas: 'Leve protetor solar, boné e água. Evento aberto ao público e famílias.',
      descricao: [
        'Um dia inteiro dedicado à formação de novos atletas, com jogos amistosos entre equipes sub-14 e sub-16 da região.',
        'Além das partidas, teremos oficinas de fundamentos do rugby e atividades recreativas para crianças e jovens.'
      ]
    },
    'rugby-na-praca': {
      data: '14 de Junho · 16h00',
      titulo: 'Rugby na Praça',
      resumo: 'Ação de divulgação do esporte com demonstrações e inscrições para novas turmas.',
      local: 'Praça Central',
      entrada: 'Entrada gratuita',
      dicas: 'Atividade ao ar livre, ideal para ir com amigos e família.',
      descricao: [
        'Vamos levar o rugby para o coração da cidade! O evento terá demonstrações práticas, brincadeiras com bola para crianças e um espaço para tirar dúvidas sobre os treinos.',
        'Quem tiver interesse poderá fazer a pré-inscrição para as novas turmas masculino, feminino e base diretamente no local.'
      ]
    },
    'noite-do-orgulho': {
      data: '28 de Junho · 18h00',
      titulo: 'Noite do Orgulho TRC',
      resumo: 'Celebração da diversidade e inclusão no esporte com roda de conversa e música.',
      local: 'Sede do Touros RC',
      entrada: 'Entrada solidária (1 kg de alimento)',
      dicas: 'Os alimentos arrecadados serão doados para instituições locais.',
      descricao: [
        'O rugby é de todo mundo. Na Noite do Orgulho TRC celebramos a diversidade dentro e fora de campo, reforçando nosso compromisso com um ambiente seguro e acolhedor.',
        'A programação inclui roda de conversa com convidados da comunidade LGBTQIA+, música e confraternização.'
      ]
    },
    'churrasco-da-base': {
      data: '12 de Julho · 11h00',
      titulo: 'Churrasco da Base',
      resumo: 'Encerramento do primeiro semestre das categorias de base.',
      local: 'Campo Municipal — Área de convivência',
      entrada: 'Ingressos antecipados',
      dicas: 'Procure a diretoria ou os treinadores da base para adquirir seu ingresso.',
      descricao: [
        'Encerramos o primeiro semestre das categorias de base com um grande encontro entre atletas, treinadores e famílias.',
        'Teremos apresentação das equipes, entrega de lembranças aos participantes e almoço coletivo na área de convivência.'
      ]
    }
  };

  var params = new URLSearchParams(window.location.search);
  var id = params.get('id');
  var ev = EVENTOS[id];

  if (!ev) {
    evTitulo.textContent = 'Evento não encontrado';
    document.getElementById('ev-data').textContent = 'Ops';
    document.getElementById('ev-resumo').textContent = 'O evento que você procurou não está disponível ou o link está incorreto.';
    return;
  }

  document.title = ev.titulo + ' — Tamanduás-Bandeira Rugby Clube';
  document.getElementById('ev-data').textContent = ev.data;
  evTitulo.textContent = ev.titulo;
  document.getElementById('ev-resumo').textContent = ev.resumo;
  document.getElementById('ev-info-data').textContent = ev.data;
  document.getElementById('ev-info-local').textContent = ev.local;
  document.getElementById('ev-info-entrada').textContent = ev.entrada;
  document.getElementById('ev-info-dicas').textContent = ev.dicas;

  var descBox = document.getElementById('ev-descricao');
  descBox.innerHTML = '';
  ev.descricao.forEach(function (paragrafo) {
    var p = document.createElement('p');
    p.textContent = paragrafo;
    descBox.appendChild(p);
  });
})();
