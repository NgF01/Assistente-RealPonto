// E-mail de envio (pedido do cliente): o botão "Abrir e-mail" do checklist de envio abre o e-mail já endereçado à RealPonto,
// com o assunto do envio da planilha dos novos horários e um texto preenchido com os dados do cliente.
// Analista (opcional, escolhido no passo 3): vai em Para, com cópia (cc) para o coordenador do suporte; sem analista, o coordenador vai em Para.
// O link mailto fica com até 2.000 caracteres: no Windows, o Chrome e o Edge deixam de abrir um link mailto perto de 2.048.
const { base, H, download, assert, eq } = require('./lib');

const MAIL = 'lucas.primitz@realponto.com.br';
// analistas da RealPonto, em ordem alfabética (lista passada pelo cliente)
const ANL = [['Danilo Candido', 'danilo.candido@realponto.com.br'], ['Guilherme Pasqualetti', 'guilherme.pasqualetti@realponto.com.br'], ['Gustavo Soares', 'gustavo.soares@realponto.com.br'], ['Henrique Silva', 'henrique.silva@realponto.com.br'], ['Janaina Pereira', 'janaina.pereira@realponto.com.br'], ['Lucas Ferreira', 'lucas.ferreira@realponto.com.br'], ['Maria Pereira', 'maria.pereira@realponto.com.br'], ['Nathan França', 'nathan.franca@realponto.com.br'], ['Tarcisio Lucas', 'tarcisio.lucas@realponto.com.br'], ['Vinicius Neves', 'vinicius.neves@realponto.com.br'], ['Vinicius Sousa', 'vinicius.sousa@realponto.com.br']];
const ROT = 'Analista que fechou a proposta com você (opcional)';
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
      // o que aparece no passo 3 cabe no cartão (celular: sem rolagem lateral). O que não aparece (opções da lista fechada) tem retângulo vazio e fica de fora
      eq(await p.evaluate(() => { const l = document.querySelector('#fim li[data-step="3"]'), r = l.getBoundingClientRect();
        return [...l.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width || b.height; }).map(e => { const b = e.getBoundingClientRect(); return b.right <= r.right + 0.5 && b.left >= r.left - 0.5 ? null : e.tagName + '.' + e.className; }).filter(Boolean).concat(document.documentElement.scrollWidth <= innerWidth ? [] : ['rolagem lateral']); }), [], 'passo 3 cabe na tela');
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
    name: 'e-mail de envio: analista que fechou a proposta (opcional) vai em Para, com cópia para o coordenador, e entra no texto; a escolha fica salva',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: base() });
      assert(await download(p, () => p.click('[data-a=gen]')), 'xlsx não foi baixado');
      await p.waitForSelector('#fim.on a.mb');
      // lista: "Não sei ou não lembro" (padrão) e os 11 analistas em ordem alfabética, com o e-mail de cada um
      eq(await p.evaluate(() => [...document.querySelectorAll('#fim #ana option')].map(o => [o.text, o.value, o.selected])), [['Não sei ou não lembro', '', true], ...ANL.map(([n, e]) => [n, e, false])], 'lista de analistas');
      // rótulo: no computador, o seletor customizado leva o nome do campo e a escolha atual; no celular, o seletor é o nativo
      eq(await p.evaluate(() => { const s = document.querySelector('#ana'), w = s.closest('.cs'); return [s.closest('label').firstChild.textContent, w ? w.querySelector('.cs-b').getAttribute('aria-label') : null]; }),
        [ROT, vp == 'desktop' ? ROT + ': Não sei ou não lembro' : null], 'rótulo do seletor');
      const pick = async (nome, valor) => {
        if (vp == 'desktop') {
          await p.click('#fim .cs-b');
          // com a lista aberta, o checklist continua acima de tudo (a lista não baixa o z-index do fundo)
          eq(await p.evaluate(() => getComputedStyle(document.querySelector('#fim')).zIndex), '200', 'checklist acima de tudo com a lista aberta');
          await p.click(`#fim .cs-l .cs-o >> text="${nome}"`);
        } else await p.selectOption('#ana', valor);
      };
      await pick('Tarcisio Lucas', 'tarcisio.lucas@realponto.com.br');
      const href = await p.getAttribute('#fim a.mb', 'href'), m = parse(href);
      eq([m.to, m.keys, m.q.cc], ['tarcisio.lucas@realponto.com.br', ['cc', 'subject', 'body'], MAIL], 'Para: analista; Cc: coordenador');
      eq(m.q.subject, ASS + ' – Ação & Cia Ltda', 'assunto');
      eq(m.q.body.split('\r\n'), [...CORPO.slice(0, 7), 'Analista: Tarcisio Lucas', ...CORPO.slice(7)], 'linha Analista depois do contato');
      eq(await p.evaluate(() => document.querySelector('#fim li[data-step="3"] small').textContent),
        `O e-mail abre com os destinatários, o assunto e o texto já preenchidos. Anexe os dois arquivos da pasta Downloads e envie para tarcisio.lucas@realponto.com.br, com cópia para ${MAIL}.`, 'passo 3 com o analista');
      // a escolha fica salva e fica fora da assinatura dos dados: o arquivo gerado continua valendo
      eq(await p.evaluate(() => [JSON.parse(localStorage.getItem('e52b')).ana, S.done, S.gsig === dsig(), !!document.querySelector('#regen'), document.querySelector('#fim').classList.contains('on')]),
        ['tarcisio.lucas@realponto.com.br', 1, true, false, true], 'escolha salva, sem pedir para gerar de novo');
      // reabrir o checklist mantém a escolha e o link
      await p.click('#fim .big');
      await p.click('#done [data-a=fim]');
      await p.waitForSelector('#fim.on #ana', { state: 'attached' });
      eq([await p.evaluate(() => document.querySelector('#fim.on #ana').value), await p.getAttribute('#fim.on a.mb', 'href')], ['tarcisio.lucas@realponto.com.br', href], 'reaberto com a mesma escolha');
      if (vp == 'desktop') {
        // teclado no seletor customizado: Enter abre a lista, Escape fecha só a lista (o checklist continua aberto e o foco fica no seletor), outro Escape fecha o checklist
        const st = () => p.evaluate(() => [!!document.querySelector('#fim .cs.open'), !!document.querySelector('#fim.on'), document.activeElement === document.querySelector('#fim .cs-b')]);
        await p.focus('#fim .cs-b'); await p.keyboard.press('Enter');
        eq(await st(), [true, true, true], 'Enter abre a lista');
        await p.keyboard.press('Escape');
        eq(await st(), [false, true, true], 'Escape fecha só a lista');
        await p.keyboard.press('Escape');
        eq((await st()).slice(0, 2), [false, false], 'outro Escape fecha o checklist');
        await p.click('#done [data-a=fim]');
        await p.waitForSelector('#fim.on #ana', { state: 'attached' });
      }
      // de volta a "Não sei ou não lembro": só o coordenador, em Para, e o texto sem a linha Analista
      await pick('Não sei ou não lembro', '');
      const m2 = parse(await p.getAttribute('#fim a.mb', 'href'));
      eq([m2.to, m2.keys, m2.q.body.split('\r\n')], [MAIL, ['subject', 'body'], CORPO], 'sem analista');
      eq(await p.evaluate(() => JSON.parse(localStorage.getItem('e52b')).ana), '', 'escolha apagada');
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
        const run = (o, ana = '') => { S.emp = Object.assign({}, emp, o); S.ana = ana; const u = mto(fnm('.xlsx')); S.emp = emp; S.ana = ''; return u; };
        const LG = { empresa: 'Comércio e Indústria de Alimentos São João da Boa Vista '.repeat(6).trim(), resp: 'Maria da Conceição Antônia de Araújo Gonçalves '.repeat(4).trim() }, EM = { empresa: '😀'.repeat(400), resp: '😀'.repeat(300), contato: '😀'.repeat(300) }, GP = 'guilherme.pasqualetti@realponto.com.br';
        out.cheio = run({});
        out.semOpc = run({ contato: '', sis: '' });
        out.longo = run(LG);
        out.emoji = run(EM);
        out.ana = run({}, GP);
        out.anaLongo = run(LG, GP);
        out.anaEmoji = run(EM, GP);
        // estado salvo: só um analista da lista vale; a escolha não entra na assinatura dos dados
        const raw = JSON.parse(JSON.stringify(S)), ns = v => { const x = JSON.parse(JSON.stringify(raw)); if (v === undefined) delete x.ana; else x.ana = v; const n = normS(x); return [n.S.ana, n.fx]; };
        out.normS = [ns(undefined), ns(''), ns('tarcisio.lucas@realponto.com.br'), ns('x@y.com'), ns(5)];
        const a = dsig(); S.ana = GP; out.dsig = dsig() === a; S.ana = '';
        out.mail = MAIL;
        return out;
      }, [MAIL]);
      const b = k => parse(r[k]).q.body.split('\r\n');
      // 3 horários e 4 funcionários
      eq(b('cheio').filter(l => l.startsWith('Total')), ['Total de horários: 3', 'Total de funcionários: 4'], 'contagens');
      // contato e sistema de ponto vazios: as linhas não aparecem
      eq(b('semOpc').slice(4, 9), ['Empresa: Ação & Cia Ltda', 'Responsável: Ana Lúcia', 'Início da nova escala 5x2: 16/12/2026', 'Total de horários: 3', 'Total de funcionários: 4'], 'sem contato e sem sistema');
      // nomes longos: o link continua com até 2.000 caracteres, com destinatário, assunto e texto
      for (const k of ['cheio', 'semOpc', 'longo', 'emoji', 'ana', 'anaLongo', 'anaEmoji']) {
        const m = parse(r[k]), an = k.startsWith('ana');
        assert(r[k].length <= 2000, `${k}: link com ${r[k].length} caracteres`);
        eq([m.to, m.q.cc], an ? ['guilherme.pasqualetti@realponto.com.br', MAIL] : [MAIL, undefined], k + ': destinatário e cópia');
        assert(m.q.subject.startsWith(ASS), k + ': assunto ' + m.q.subject);
        eq(m.q.body.split('\r\n')[0], 'Olá, equipe RealPonto!', k + ': início do texto');
      }
      const lg = parse(r.longo);
      assert(lg.q.subject.endsWith('…') && lg.q.body.includes('Total de funcionários: 4'), 'nome longo encurtado com reticências, dados mantidos: ' + lg.q.subject);
      // nomes de arquivo longos: cortados no meio, o fim (.xlsx e _importacao.csv) continua aparecendo
      const ax = lg.q.body.split('\r\n').filter(l => l.startsWith('- '));
      assert(ax.length == 2 && ax.every(l => l.includes('…') && l.startsWith('- Escala5x2_Comercio_e_')) && ax[0].endsWith('.xlsx') && ax[1].endsWith('_importacao.csv'), 'arquivos com nome longo: ' + ax.join(' | '));
      // analista: linha no texto, logo depois do contato
      eq(b('ana').slice(6, 9), ['Contato: ana@x.com', 'Analista: Guilherme Pasqualetti', 'Sistema de ponto: RHiD'], 'linha Analista');
      // estado salvo: [ausente, vazio, da lista, fora da lista, número] → [valor, correções]
      eq(r.normS, [['', 0], ['', 0], ['tarcisio.lucas@realponto.com.br', 0], ['', 1], ['', 1]], 'analista no estado salvo');
      eq(r.dsig, true, 'analista fora da assinatura dos dados');
    },
  },
];
