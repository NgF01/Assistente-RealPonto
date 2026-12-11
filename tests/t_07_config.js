// C4: hora extra mínima de 50% e tolerância CLT Art. 58 travada por padrão.
const { base, H, fillB, download, readXlsx, readCsv, assert, eq } = require('./lib');
const wiz2 = (o = {}) => { const s = base(); s.max = 1; s.hor[0] = H(Object.assign({ fin: false, pg: 2 }, o)); s.act = 0; return s; };
const row = (sh, k) => sh.find(r => r[0] === k);
const DIAS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo', 'Feriado'];

module.exports = [
  {
    name: 'C4: Art. 58 vem marcado e travado (5/5 por marcação, 10/10 por dia)',
    fn: async ({ open }) => {
      const { p } = await open();
      // passo 2 com a linha "Tolerâncias" aberta (página nova, ainda atrás da tela de abertura: só o estado é conferido)
      await p.evaluate(() => { S.max = 1; S.hor[0].pg = 2; S.act = 0; CFO = 'tol'; rs(1); });
      eq(await p.evaluate(() => ['tolE', 'tolF', 'limE', 'limF'].map(k => { const e = document.querySelector(`#c1 input[data-k=${k}]`); return [e.value, e.disabled]; })), [['5', true], ['5', true], ['10', true], ['10', true]], 'campos travados');
      assert(await p.isChecked('#c1 input[data-k=art58]'), 'Art. 58 marcado');
    },
  },
  {
    name: 'C4: hora extra vazia ou abaixo de 50% não avança; 50/100 vai para o xlsx',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz2({ hx: 'alterar', hx1: '', hx2: '' }) });
      await p.click('[data-a=cfm][data-k=hx][data-i="0"]'); // abre a linha "Hora extra" do passo 2
      eq(await p.evaluate(() => ['hx1', 'hx2'].map(k => document.querySelector(`#c1 input[data-k=${k}]`).closest('label').textContent.trim())), ['Dias de trabalho (%)', 'Descanso/feriado (%)'], 'rótulos dos percentuais na tela');
      eq(await p.evaluate(() => { const [a, b] = ['hx1', 'hx2'].map(k => document.querySelector(`#c1 input[data-k=${k}]`).getBoundingClientRect().top); return a === b; }), true, 'os dois campos na mesma altura (rótulos de uma linha)');
      const tenta = async () => { await p.click('[data-a=wn][data-i="0"]'); return p.locator('#wm0').innerText(); };
      assert((await tenta()).includes('entre 50% e 300%'), 'vazio bloqueia');
      await fillB(p, '#c1 input[data-k=hx1]', '40'); await fillB(p, '#c1 input[data-k=hx2]', '100');
      assert((await tenta()).includes('entre 50% e 300%'), '40% bloqueia');
      await fillB(p, '#c1 input[data-k=hx1]', '50');
      await tenta(); eq(await p.evaluate(() => S.hor[0].pg), 3, 'avançou ao passo 3');
      await p.click('[data-a=wf][data-i="0"]'); await p.click('[data-n="1"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      const X = readXlsx(x.file).data['Horários criados'];
      eq(row(X, 'HE dias de trabalho'), ['HE dias de trabalho', '50%', 'HE descanso e feriado', '100%', 'DSR', 'Padrão do sistema', null], 'xlsx: percentuais em células separadas');
      eq(DIAS.map(d => row(X, d)[6]), ['50%', '50%', '50%', '50%', '50%', '100%', '100%', '100%'], 'xlsx: hora extra por dia (trabalho 50%; folga e feriado 100%)');
    },
  },
  {
    name: 'hora extra pela escala: dia de Trabalho usa o 1º percentual; Folga, Extra e feriado usam o 2º (domingo de trabalho usa o 1º); padrão nas duas células',
    fn: async ({ open }) => {
      const s = base(); s.hor[0] = H({ hx: 'alterar', hx1: '60', hx2: '100', dias: ['F', 'T', 'T', 'T', 'T', 'E', 'T'] });
      s.hor.push(H({ id: '2', apelido: 'Padrão' })); s.fun.push({ mat: '9', nome: 'Rui', h: '2' });
      const { p } = await open({ state: s });
      await p.evaluate(() => show(2));
      const x = await download(p, () => p.evaluate(() => gen()));
      assert(x, 'xlsx não foi baixado');
      const X = readXlsx(x.file).data['Horários criados'];
      const ini = X.findIndex(r => r[0] === 'HE dias de trabalho'), ini2 = X.findIndex((r, n) => n > ini && r[0] === 'HE dias de trabalho');
      const h1 = X.slice(0, ini2), h2 = X.slice(ini2);
      eq(row(h1, 'HE dias de trabalho'), ['HE dias de trabalho', '60%', 'HE descanso e feriado', '100%', 'DSR', 'Padrão do sistema', null], 'horário 1: células');
      eq(DIAS.map(d => [d, row(h1, d)[1], row(h1, d)[6]]), [['Segunda-feira', 'Folga', '100%'], ['Terça-feira', '08:00', '60%'], ['Quarta-feira', '08:00', '60%'], ['Quinta-feira', '08:00', '60%'], ['Sexta-feira', '08:00', '60%'], ['Sábado', 'Extra', '100%'], ['Domingo', '08:00', '60%'], ['Feriado', 'Dia de feriado', '100%']], 'horário 1: por dia');
      eq(row(h2, 'HE dias de trabalho'), ['HE dias de trabalho', 'Padrão do sistema', 'HE descanso e feriado', 'Padrão do sistema', 'DSR', 'Padrão do sistema', null], 'horário 2 (padrão): células');
      eq([...new Set(DIAS.map(d => row(h2, d)[6]))], ['Padrão do sistema'], 'horário 2 (padrão): por dia');
    },
  },
  {
    name: 'C4: tolerância personalizada (desmarcar Art. 58) é validada e exportada',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz2() });
      await p.click('[data-a=cfm][data-k=tol][data-i="0"]'); // abre a linha "Tolerâncias" do passo 2
      await p.click('#c1 input[data-k=art58]');
      await fillB(p, '#c1 input[data-k=tolE]', '-3');
      await p.click('[data-a=wn][data-i="0"]');
      assert((await p.locator('#wm0').innerText()).includes('de 0 a 60'), 'valor negativo bloqueia');
      await fillB(p, '#c1 input[data-k=tolE]', '10');
      await p.click('[data-a=wn][data-i="0"]'); await p.click('[data-a=wf][data-i="0"]'); await p.click('[data-n="1"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      const hq = readXlsx(x.file).data['Horários criados'];
      eq([row(hq, 'Tol. de extra')[1], row(hq, 'Tolerância')[1], row(hq, 'Tolerância')[5]], ['10 min por marcação', 'Personalizada', 'Extra 10 min · Falta 10 min'], 'xlsx');
      const c = await download(p, () => p.click('#fim [data-a=csv]'));
      const C = readCsv(c.file);
      // colunas novas entram no fim: as 3 da tolerância e, depois, Folgas (folga rotativa)
      eq(C.rows[0].slice(-4), ['ToleranciaArt58', 'LimiteDiarioExtra', 'LimiteDiarioFalta', 'Folgas'], 'colunas novas no fim');
      eq([C.rows[1][11], C.rows[1][12], ...C.rows[1].slice(-4)], ['10', '5', 'Nao', '10', '10', 'Fixas'], 'csv');
    },
  },
  {
    name: 'C4: estado salvo com % vazio não gera; estado antigo com tolerância 10 mantém o valor',
    fn: async ({ open }) => {
      const s = base(); s.hor[0] = H({ hx: 'alterar', hx1: '' });
      const { p } = await open({ state: s });
      eq(await download(p, () => p.click('[data-a=gen]')), null, 'não baixa');
      assert((await p.locator('#done .msg').innerText()).includes('Horário 1: Informe os percentuais'), 'mensagem');
      const s2 = base(); s2.hor[0] = H({ tolE: '10' }); delete s2.hor[0].art58;
      const o = await open({ state: s2 });
      eq(await o.p.evaluate(() => [S.hor[0].art58, S.hor[0].tolE, S.hor[0].tolF]), [false, '10', '5'], 'migração preserva');
    },
  },
];
