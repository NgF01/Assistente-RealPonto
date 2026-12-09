// E-mail de envio (pedido do cliente): o botão "Abrir e-mail" do checklist de envio abre o e-mail já endereçado à RealPonto,
// com o assunto do envio da planilha dos novos horários e um texto preenchido com os dados do cliente.
// O link mailto fica com até 2.000 caracteres: no Windows, o Chrome e o Edge não abrem um link mailto maior que 2.048.
const { base, H, download, assert, eq } = require('./lib');

const MAIL = 'lucas.primitz@realponto.com.br';
const ASS = 'Envio da planilha dos novos horários (escala 5x2)';
// separa destinatário, assunto e texto de um link mailto
const parse = href => {
  assert(href.startsWith('mailto:'), 'não é mailto: ' + href.slice(0, 60));
  const [to, qs = ''] = href.slice(7).split('?'), q = {};
  qs.split('&').filter(Boolean).forEach(x => { const i = x.indexOf('='); q[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); });
  return { to: decodeURIComponent(to), q, keys: Object.keys(q) };
};
// texto esperado para o estado base() (1 horário, 2 funcionários)
const CORPO = [
  'Olá, equipe RealPonto!',
  '',
  'Segue em anexo a planilha criada referente aos novos horários da escala 5x2 da empresa Ação & Cia Ltda, junto com o arquivo de importação para o sistema de ponto.',
  '',
  'Empresa: Ação & Cia Ltda',
  'Responsável: Ana Lúcia',
  'Contato: ana@x.com',
  'Sistema de ponto: RHiD',
  'Início da nova escala 5x2: 16/12/2026',
  'Total de horários: 1',
  'Total de funcionários: 2',
  '',
  'Arquivos em anexo:',
  '- Escala5x2_Acao_Cia_Ltda.xlsx',
  '- Escala5x2_Acao_Cia_Ltda_importacao.csv',
  '',
  'Fico à disposição para qualquer dúvida.',
  '',
  'Atenciosamente,',
  'Ana Lúcia',
  'Ação & Cia Ltda',
];

module.exports = [
  {
    name: 'e-mail de envio: destinatário, assunto e texto com os dados do cliente; nomes dos arquivos iguais aos baixados',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: base() });
      const x = await download(p, () => p.click('[data-a=gen]'));
      assert(x, 'xlsx não foi baixado');
      await p.waitForSelector('#fim.on a.mb');
      const href = await p.getAttribute('#fim a.mb', 'href');
      const m = parse(href);
      eq([m.to, m.keys], [MAIL, ['subject', 'body']], 'destinatário e campos do link');
      eq(m.q.subject, ASS + ' – Ação & Cia Ltda', 'assunto');
      eq(m.q.body.split('\r\n'), CORPO, 'texto do e-mail');
      // quebras de linha em CRLF (%0D%0A), como pede o padrão do mailto; nenhuma quebra solta
      assert(!href.split('%0D%0A').join('').includes('%0A') && !href.split('%0D%0A').join('').includes('%0D'), 'quebra de linha fora de CRLF');
      assert(href.length <= 2000, 'link com ' + href.length + ' caracteres');
      // os nomes no texto são os dos arquivos baixados
      const c = await download(p, () => p.click('#fim [data-a=csv]'));
      assert(c, 'csv não foi baixado');
      eq(CORPO.filter(l => l.startsWith('- ')), ['- ' + x.name, '- ' + c.name], 'arquivos em anexo');
      // o passo 3 mostra o destinatário, para quem envia sem o programa de e-mail
      eq(await p.evaluate(() => document.querySelector('#fim li[data-step="3"] small').textContent),
        `O e-mail abre com o destinatário, o assunto e o texto já preenchidos. Anexe os dois arquivos da pasta Downloads e envie para ${MAIL}.`, 'passo 3');
      // o endereço cabe no cartão (celular: quebra dentro da linha, sem rolagem lateral)
      eq(await p.evaluate(() => { const l = document.querySelector('#fim li[data-step="3"]'), r = l.getBoundingClientRect();
        return [...l.querySelectorAll('*')].every(e => { const b = e.getBoundingClientRect(); return b.right <= r.right + 0.5 && b.left >= r.left - 0.5; }) && document.documentElement.scrollWidth <= innerWidth; }), true, 'passo 3 cabe na tela');
      // celular: o botão fica abaixo do texto, alinhado com ele, e o endereço numa linha só; computador: o botão fica ao lado do texto
      const lay = await p.evaluate(() => { const l = document.querySelector('#fim li[data-step="3"]'), d = l.querySelector('div').getBoundingClientRect(), a = l.querySelector('a.mb').getBoundingClientRect();
        return { abaixo: a.top >= d.bottom - 0.5, alinhado: Math.abs(a.left - d.left) < 1, linhas: l.querySelector('.mla').getClientRects().length }; });
      eq(lay, { abaixo: vp == 'mobile', alinhado: vp == 'mobile', linhas: 1 }, 'botão e endereço do passo 3');
      // clicar no botão marca o passo 3 (o teste impede a abertura do programa de e-mail)
      await p.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a[href^="mailto:"]')) e.preventDefault(); }, true));
      await p.click('#fim a.mb');
      eq(await p.evaluate(() => [document.querySelector('#fim li[data-step="3"]').classList.contains('dn2'), document.querySelector('#fim li[data-step="3"] span').textContent]), [true, '✓'], 'passo 3 marcado');
      // reabrir o checklist pelo botão da etapa Conferir mantém o mesmo e-mail
      await p.click('#fim .big');
      await p.click('#done [data-a=fim]');
      eq(await p.getAttribute('#fim.on a.mb', 'href'), href, 'mesmo link ao reabrir');
    },
  },
  {
    name: 'e-mail de envio: linhas opcionais, contagens, nomes longos (até 2.000 caracteres) e caracteres especiais',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base();
      s.hor = [H(), H({ id: '2', apelido: 'Loja' }), H({ id: '3', apelido: 'Noite' })];
      s.fun.push({ mat: '0789', nome: 'Zé Leão', h: '2' }, { mat: '0790', nome: 'Rita Luz', h: '3' });
      const { p } = await open({ state: s });
      const r = await p.evaluate(([MAIL]) => {
        const out = {}, emp = Object.assign({}, S.emp);
        const run = o => { S.emp = Object.assign({}, emp, o); const u = mto(fnm('.xlsx')); S.emp = emp; return u; };
        out.cheio = run({});
        out.semOpc = run({ contato: '', sis: '' });
        out.longo = run({ empresa: 'Comércio e Indústria de Alimentos São João da Boa Vista '.repeat(6).trim(), resp: 'Maria da Conceição Antônia de Araújo Gonçalves '.repeat(4).trim() });
        out.emoji = run({ empresa: '😀'.repeat(400), resp: '😀'.repeat(300), contato: '😀'.repeat(300) });
        out.mail = MAIL;
        return out;
      }, [MAIL]);
      const b = k => parse(r[k]).q.body.split('\r\n');
      // 3 horários e 4 funcionários
      eq(b('cheio').filter(l => l.startsWith('Total')), ['Total de horários: 3', 'Total de funcionários: 4'], 'contagens');
      // contato e sistema de ponto vazios: as linhas não aparecem
      eq(b('semOpc').slice(4, 9), ['Empresa: Ação & Cia Ltda', 'Responsável: Ana Lúcia', 'Início da nova escala 5x2: 16/12/2026', 'Total de horários: 3', 'Total de funcionários: 4'], 'sem contato e sem sistema');
      // nomes longos: o link continua com até 2.000 caracteres, com destinatário, assunto e texto
      for (const k of ['cheio', 'semOpc', 'longo', 'emoji']) {
        const m = parse(r[k]);
        assert(r[k].length <= 2000, `${k}: link com ${r[k].length} caracteres`);
        eq(m.to, MAIL, k + ': destinatário');
        assert(m.q.subject.startsWith(ASS), k + ': assunto ' + m.q.subject);
        eq(m.q.body.split('\r\n')[0], 'Olá, equipe RealPonto!', k + ': início do texto');
      }
      const lg = parse(r.longo);
      assert(lg.q.subject.endsWith('…') && lg.q.body.includes('Total de funcionários: 4'), 'nome longo encurtado com reticências, dados mantidos: ' + lg.q.subject);
      // nomes de arquivo longos: cortados no meio, o fim (.xlsx e _importacao.csv) continua aparecendo
      const ax = lg.q.body.split('\r\n').filter(l => l.startsWith('- '));
      assert(ax.length == 2 && ax.every(l => l.includes('…') && l.startsWith('- Escala5x2_Comercio_e_')) && ax[0].endsWith('.xlsx') && ax[1].endsWith('_importacao.csv'), 'arquivos com nome longo: ' + ax.join(' | '));
    },
  },
];
