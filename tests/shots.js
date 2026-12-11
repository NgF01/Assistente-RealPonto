// Capturas de tela (desktop 1366x900 e mobile 390x844, escala 2) de cenários nomeados.
// Uso: node tests/shots.js c1 [outro ...]   → arquivos em shots/<cenario>-<vp>.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { base, H, fillB, urlOf, closeBrowser } = require('./lib');
const DIR = path.join(__dirname, '..', 'shots'); fs.mkdirSync(DIR, { recursive: true });
const wiz = (o = {}) => { const s = base(); s.max = 1; s.hor[0] = H(Object.assign({ fin: false }, o)); s.act = 0; return s; };

// tira o estilo que solta o cabeçalho fixo (posto para os recortes): nas capturas da tela inteira, o cabeçalho fica como o usuário vê
const semFixo = p => p.evaluate(() => document.querySelectorAll('style').forEach(e => { if (e.textContent.startsWith('.stw{position:static')) e.remove(); }));
const SC = {
  c4: { state: () => { const s = wiz({ pg: 2, hx: 'alterar', hx1: '40', hx2: '100' }); return s; }, act: async p => { await p.click('[data-a=wn][data-i="0"]'); }, el: '#wc0' },
  c5: { state: () => { const s = wiz({ pg: 3 }); s.fun.push({ mat: '', nome: 'Carlos Souza', h: '1' }); return s; }, act: async p => { await p.click('[data-a=wf][data-i="0"]'); }, el: '#wc0' },
  lim_ok: { state: () => wiz(), el: '#pv0' },
  lim_alto: { state: () => wiz({ sai: '17:36' }), el: '#pv0' },
  m5: { state: () => { const s = wiz({ pg: 3 }); s.hor.push(H({ id: '2' })); s.fun.push({ mat: '3', nome: 'Maria Souza', h: '1' }, { mat: '4', nome: 'Pedro', h: '1' }); return s; }, act: async p => { await p.locator('#qf0').pressSequentially('maria'); await p.click('[data-l=selall]'); }, el: '#wc0' },
  m6: { state: () => { const s = require('./lib').base(); s.hor.push(H({ id: '2', apelido: 'Turno' })); s.fun.push({ mat: '77', nome: 'Carlos Souza', h: '9' }, { mat: '78', nome: 'Rita Lima', h: '9' }); return s; }, act: async p => { await p.click('[data-g="1"]'); }, el: '#orf' },
  m9: { state: () => { const s = require('./lib').base(); s.done = 1; s.gsig = 'x'; s.fname = 'Escala5x2_Acao_Cia_Ltda.xlsx'; return s; }, act: async p => { await p.evaluate(() => { save(); show(2); }); }, el: '#c2 > :first-child' },
  m10: { state: () => { const s = wiz({ pg: 3 }); s.hor.push(H({ id: '2', apelido: 'Turno' })); s.fun.push({ mat: '3', nome: 'Pedro Alves', h: '1' }, { mat: '4', nome: 'Paulo Lima', h: '1' }); return s; }, act: async p => { await p.locator('#c1 .fr .sk').nth(0).click(); await p.locator('#c1 .fr .sk').nth(2).click(); await require('./lib').setSel(p, '#mvs0', '2'); }, el: '#wc0' },
  m12a: { state: () => { const s = require('./lib').base(); s.max = 1; return s; }, act: async p => { await p.evaluate(() => { const a = document.querySelector('#stp a[data-g="0"]'); a.focus(); a.blur(); }); await p.evaluate(() => document.querySelector('#stp a[data-g="1"]').previousElementSibling.previousElementSibling.focus()); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); }, el: '#stp' },
  m12b: { state: () => require('./lib').base(), act: async (p, vp) => { await p.evaluate(() => show(0)); await p.waitForTimeout(100); if (vp == 'mobile') return; await p.evaluate(() => { const e = document.querySelector('.cs:has(select[data-k=sis])'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 120); }); await p.focus('.cs:has(select[data-k=sis]) .cs-b'); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); } },
  m12c: { state: () => { const s = require('./lib').base(); s.max = 1; s.hor.push(H({ id: '2', apelido: 'Turno' })); return s; }, act: async p => { await p.focus('[data-a=rh][data-i="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(120); }, el: '.fimw.on .fimc' },
  m12d: { state: () => wiz({ pg: 1 }), act: async p => { await p.focus('[data-a=wn][data-i="0"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); }, el: '#wc0 .wb' },
  b1: { state: () => { const s = require('./lib').base(); s.max = 1; s.hor.push(H({ id: '2', apelido: 'Turno' })); s.fun.push({ mat: '9', nome: 'Zeca', h: '2' }); return s; }, act: async p => { await require('./lib').setSel(p, 'select[data-k=qtd]', '1'); }, el: '#c1 .qc' },
  tm: { state: () => wiz(), act: async (p, vp) => { const c = '#c1 input.ce[data-d="1"][data-k=sai]'; await (vp == 'mobile' ? p.tap(c) : p.click(c)); await p.keyboard.type('25:00'); await p.keyboard.press('Tab'); await p.waitForTimeout(80); }, el: '#pv0' },
  tm1: { state: () => wiz(), act: async (p, vp) => { const c = '#c1 input.ce[data-d="0"][data-k=sai]'; await (vp == 'mobile' ? p.tap(c) : p.click(c)); await p.keyboard.type('1773'); await p.keyboard.press('Tab'); await p.waitForTimeout(80); }, el: '#pv0' },
  f0: { state: () => require('./lib').base(), act: async p => { await p.evaluate(() => { show(0); scrollTo(0, 0); }); } },
  f1: { state: () => wiz(), el: '#wc0' },
  f2: { state: () => require('./lib').base(), act: async p => { await p.evaluate(() => show(2)); }, el: '#c2' },
  conc: { state: () => wiz({ pg: 3 }), el: '#wc0 .wb' },
  vwr: { state: () => require('./lib').base(), act: async p => { await p.click('#pdf'); await p.click('[data-pdf=rhid]'); await p.waitForTimeout(400); } },
  he: { state: () => wiz({ pg: 2, hx: 'alterar', hx1: '60', hx2: '100' }), act: async p => { await p.evaluate(() => { CFO = 'hx'; rs(1); }); }, el: '#wc0 [data-cr=hx]' },
  // máscara de hora: 000000 na Entrada de segunda (o caso da captura do usuário) e 17 digitado na Saída de terça, ainda com o foco
  mask: { state: () => wiz(), act: async (p, vp) => { const t = c => (vp == 'mobile' ? p.tap(c) : p.click(c)), a = '#c1 input.ce[data-d="0"][data-k=ent]', b = '#c1 input.ce[data-d="1"][data-k=sai]'; await t(a); await p.keyboard.type('000000'); await p.waitForTimeout(700); await t(b); await p.keyboard.type('17'); await p.waitForTimeout(80); }, el: '#pv0' },
  // hora noturna reduzida: prévia do Turno 3 (22:00–02:00 / 03:00–07:24) e o card do Conferir
  not: { state: () => wiz({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' }), el: '#pv0' },
  notc: { state: () => { const s = require('./lib').base(); s.hor = [H({ apelido: 'Noite', ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' })]; return s; }, act: async p => { await p.evaluate(() => show(2)); }, el: '#c2 .hc' },
  // datas digitadas: 31/02/2027 recusada no início da escala (navegador em inglês com LOC=en-US) e data própria do horário
  dat: { state: () => require('./lib').base(), act: async (p, vp) => { await p.click('#stp a[data-g="0"]'); const c = 'input[data-l=e][data-k=inicio]'; await (vp == 'mobile' ? p.tap(c) : p.click(c)); await p.keyboard.type('31022027'); await p.keyboard.press('Tab'); await p.waitForTimeout(80); }, el: '#c0' },
  datv: { state: () => wiz({ pg: 3 }), act: async (p, vp) => { const c = 'input[data-l=h][data-k=vig]'; await (vp == 'mobile' ? p.tap(c) : p.click(c)); await p.keyboard.type('1001202'); await p.waitForTimeout(80); }, el: '#wc0 div:has(> .q2):has(input[data-k=vig])' },
  // folga rotativa: pergunta e informativo do passo 1 (7 dias e 5 dias de Trabalho), prévia, card do Conferir e checklist de envio
  // folga rotativa: linha "Folgas" do passo 2, aberta, com o informativo (7 dias e 5 dias de Trabalho)
  fr: { state: () => wiz({ pg: 2, folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'T'] }), act: async p => { await p.evaluate(() => { CFO = 'folga'; rs(1); }); }, el: '#wc0 [data-cr=folga]' },
  fr5: { state: () => wiz({ pg: 2, folga: 'rotativas' }), act: async p => { await p.evaluate(() => { CFO = 'folga'; rs(1); }); }, el: '#wc0 [data-cr=folga]' },
  frp: { state: () => wiz({ folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'T'] }), el: '#pv0' },
  frc: { state: () => { const s = require('./lib').base(); s.hor = [H({ apelido: 'Loja', folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'T'] })]; return s; }, act: async p => { await p.evaluate(() => show(2)); }, el: '#c2 .hc' },
  frf: { state: () => { const s = require('./lib').base(); s.hor = [H({ apelido: 'Loja', folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'T'] })]; return s; }, act: async p => { await p.evaluate(() => { show(2); fim('Escala5x2_Acao_Cia_Ltda.xlsx'); }); await p.waitForTimeout(400); }, el: '.fimw.on .fimc' },
  // checklist de envio: passo 3 com o destinatário do e-mail
  mail: { state: () => require('./lib').base(), act: async p => { await p.evaluate(() => { show(2); fim('Escala5x2_Acao_Cia_Ltda.xlsx'); }); await p.waitForTimeout(400); }, el: '.fimw.on .fimc' },
  // checklist com o analista escolhido (passo 3: para o analista, com cópia para o coordenador) e com a lista aberta (no celular, a lista é a nativa)
  ana: { state: () => Object.assign(require('./lib').base(), { ana: 'tarcisio.lucas@realponto.com.br' }), act: async p => { await p.evaluate(() => { show(2); fim('Escala5x2_Acao_Cia_Ltda.xlsx'); }); await p.waitForTimeout(400); }, el: '.fimw.on .fimc' },
  anao: { state: () => require('./lib').base(), act: async (p, vp) => { await p.evaluate(() => { show(2); fim('Escala5x2_Acao_Cia_Ltda.xlsx'); }); await p.waitForTimeout(400); if (vp == 'desktop') { await p.click('#fim .cs-b'); await p.waitForTimeout(200); } } },
  // passo 1 do horário na tela inteira: no computador, campos à esquerda e a semana à direita (cartão ancorado abaixo do cabeçalho fixo); vazio e preenchido
  g1v: { state: () => wiz({ ent: '', p1: '', p2: '', sai: '', apelido: '' }), act: async p => { await semFixo(p); await p.evaluate(() => show(1)); await p.waitForTimeout(500); await p.evaluate(() => toCard(document.querySelector('#c1 [id^=wc]'))); await p.waitForTimeout(900); } },
  g1: { state: () => wiz(), act: async p => { await semFixo(p); await p.evaluate(() => show(1)); await p.waitForTimeout(500); await p.evaluate(() => toCard(document.querySelector('#c1 [id^=wc]'))); await p.waitForTimeout(900); } },
  // passo 2 do horário na tela inteira: no computador, almoço e virada do dia à esquerda; tolerâncias, hora extra e DSR à direita
  g2: { state: () => wiz({ pg: 2 }), act: async p => { await semFixo(p); await p.evaluate(() => show(1)); await p.waitForTimeout(500); await p.evaluate(() => toCard(document.querySelector('#c1 [id^=wc]'))); await p.waitForTimeout(900); } },
  // abas dos horários: 3 horários (1 concluído, 2 em criação, 3 vazio), com a aba 2 escolhida; e a aba 1 (concluído), com o resumo
  ab: { state: () => { const s = require('./lib').base(); s.max = 1; s.hor = [H({ apelido: 'Administrativo' }), H({ id: '2', fin: false, apelido: 'Turno noite', ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' }), H({ id: '3', fin: false, apelido: '', ent: '', p1: '', p2: '', sai: '' })]; s.act = 1; return s; }, act: async p => { await semFixo(p); await p.evaluate(() => show(1)); await p.waitForTimeout(500); await p.evaluate(() => toCard(document.querySelector('#c1 .htabs'))); await p.waitForTimeout(900); } },
  abr: { state: () => { const s = require('./lib').base(); s.max = 1; s.hor = [H({ apelido: 'Administrativo' }), H({ id: '2', fin: false, apelido: 'Turno noite' }), H({ id: '3', fin: false, apelido: '', ent: '', p1: '', p2: '', sai: '' })]; s.act = 0; return s; }, act: async p => { await semFixo(p); await p.evaluate(() => show(1)); await p.waitForTimeout(500); await p.evaluate(() => toCard(document.querySelector('#c1 .htabs'))); await p.waitForTimeout(900); } },
  c1: { state: wiz(), act: async p => { await fillB(p, 'input.ce[data-d="0"][data-k=p1]', '13:00'); await fillB(p, 'input.ce[data-d="0"][data-k=p2]', '12:00'); await p.click('[data-a=wn][data-i="0"]'); }, el: '#wc0' },
};
module.exports = { SC, wiz };

if (require.main === module) (async () => {
  const b = await chromium.launch();
  for (const name of process.argv.slice(2)) {
    const sc = SC[name]; if (!sc) { console.log('cenário desconhecido: ' + name); continue; }
    for (const [vp, o] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext({ ...o, deviceScaleFactor: 2, locale: process.env.LOC || 'pt-BR', reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.addInitScript(s => { if (window.name === '__init') return; window.name = '__init'; localStorage.clear(); localStorage.setItem('e52tour', '1'); if (s) localStorage.setItem('e52b', JSON.stringify(s)); }, typeof sc.state === 'function' ? sc.state() : sc.state);
      await p.goto(await urlOf(process.env.HTML || path.join(__dirname, '..', 'Escala_5x2_fonte.html'))); await p.waitForTimeout(200);
      await p.addStyleTag({ content: '.stw{position:static!important}.tb{display:none!important}' });
      if (sc.act) await sc.act(p, vp); await p.waitForTimeout(250);
      const f = path.join(DIR, `${name}-${vp}.png`);
      if (sc.el) { // recorte de uma captura da página inteira (a captura de elemento alto redimensiona a janela e o app redesenha)
        const r = await p.locator(sc.el).first().evaluate(e => { const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; });
        // aumenta só a altura da janela (a largura não muda, então o modo celular/desktop se mantém)
        const H0 = await p.evaluate(() => document.documentElement.scrollHeight);
        await p.setViewportSize({ width: o.viewport.width, height: Math.min(H0, 16000) }); await p.waitForTimeout(150);
        const r2 = await p.locator(sc.el).first().evaluate(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; });
        if (sc.pad) r2.height += sc.pad; await p.screenshot({ path: f, clip: r2 });
      } else await p.screenshot({ path: f, fullPage: !!sc.full });
      console.log(f); await ctx.close();
    }
  }
  await b.close(); await closeBrowser();
})();
