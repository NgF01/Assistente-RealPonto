// Remoções, busca e seleção na lista de funcionários (M3, M4, M5).
const { base, H, fillB, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M3: remover horário pede confirmação; Cancelar mantém, Confirmar remove com os funcionários',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor.push(H({ id: '2', apelido: 'Turno' })); s.fun.push({ mat: '9', nome: 'Zeca', h: '2' }); s.act = 1; // aba do horário 2
      const { p } = await open({ state: s });
      await p.click('[data-a=rh][data-i="1"]');
      eq(await p.locator('.fimw.on p').innerText(), 'Remover o Horário 2 (Turno) e os 1 funcionário(s) vinculados a ele? Esta ação não pode ser desfeita.', 'texto');
      await p.click('[data-cf="0"]');
      eq(await p.evaluate(() => [S.hor.length, S.fun.length]), [2, 3], 'cancelar mantém');
      await p.click('[data-a=rh][data-i="1"]'); await p.click('[data-cf="1"]');
      eq(await p.evaluate(() => [S.hor.length, S.fun.length]), [1, 2], 'confirmar remove');
    },
  },
];
module.exports.push({
  name: 'M4: busca feita num horário não esconde funcionários de outro; campo segue visível com busca ativa',
  fn: async ({ open }) => {
    const { base, H, fillB, eq } = require('./lib');
    const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0;
    s.hor.push(H({ id: '2', fin: true })); s.fun.push({ mat: '3', nome: 'Pedro', h: '1' }, { mat: '10', nome: 'Carla', h: '2' }, { mat: '11', nome: 'Bruno', h: '2' });
    const { p } = await open({ state: s });
    await fillB(p, '#qf0', 'zzz');
    eq(await p.evaluate(() => [...document.querySelectorAll('#c1 .fr')].filter(r => !r.hidden).length), 0, 'filtro aplicado no horário 1');
    await p.click('[data-a=wf][data-i="0"]'); await p.click('[data-a=tab][data-i="1"]'); await p.click('[data-a=we][data-i="1"]'); await p.click('[data-a=wn][data-i="1"]'); await p.click('[data-a=wn][data-i="1"]');
    eq(await p.evaluate(() => [...document.querySelectorAll('#c1 .fr')].filter(r => !r.hidden).length), 2, 'horário 2 mostra todos');
    await p.evaluate(() => { S.act = 0; S.hor[0].fin = false; S.hor[0].pg = 3; S.fun = S.fun.filter(f => f.mat != '3'); rs(1); });
    eq(await p.evaluate(() => [document.querySelectorAll('#c1 .fr').length, !!document.querySelector('#qf0'), document.querySelector('#qf0').value]), [2, true, 'zzz'], 'com 2 funcionários e busca ativa, o campo continua para poder limpar');
  },
});
module.exports.push({
  name: 'M5: com busca ativa, "Selecionar todos" marca só os encontrados; mudar a busca tira os escondidos da seleção',
  fn: async ({ open }) => {
    const { base, H, eq } = require('./lib');
    const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0; s.hor.push(H({ id: '2', fin: true }));
    s.fun.push({ mat: '3', nome: 'Maria Souza', h: '1' }, { mat: '4', nome: 'Pedro', h: '1' }, { mat: '5', nome: 'Paulo', h: '1' });
    const { p } = await open({ state: s });
    const sel = () => p.evaluate(() => [...SEL].map(g => S.fun[g].nome).sort());
    await p.locator('#qf0').pressSequentially('maria');
    eq(await p.locator('[data-l=selall]').evaluate(e => e.parentNode.textContent.trim()), 'Selecionar todos os encontrados', 'rótulo com busca');
    await p.click('[data-l=selall]');
    eq(await sel(), ['Maria Conceição', 'Maria Souza'], 'só os 2 encontrados');
    eq(await p.locator('.sbar b').innerText(), '2 selecionado(s)', 'barra');
    // a ação em lote atinge só os selecionados
    await require('./lib').setSel(p, '#mvs0', '2'); await p.click('[data-a=mvsel][data-i="0"]');
    eq(await p.evaluate(() => S.fun.filter(f => f.h == '2').map(f => f.nome).sort()), ['Maria Conceição', 'Maria Souza'], 'mover em lote só os encontrados');
    eq(await p.evaluate(() => S.fun.filter(f => f.h == '1').map(f => f.nome).sort()), ['João Ávila', 'Paulo', 'Pedro'], 'os outros ficam');
    // seleciona todos, depois refina a busca: quem some sai da seleção, o foco fica no campo
    await p.fill('#qf0', ''); await p.click('[data-l=selall]');
    eq((await sel()).length, 3, 'todos sem busca');
    await p.locator('#qf0').pressSequentially('pe');
    eq(await sel(), ['Pedro'], 'busca tira os escondidos');
    eq(await p.evaluate(() => [document.activeElement.id, document.activeElement.value]), ['qf0', 'pe'], 'foco e texto mantidos');
    eq(await p.locator('.sbar b').innerText(), '1 selecionado(s)', 'barra atualizada');
    eq(await p.locator('[data-l=selall]').isChecked(), true, 'todos os encontrados marcados');
    await p.locator('#qf0').pressSequentially('zz');
    eq(await p.evaluate(() => [SEL.size, document.querySelector('[data-l=selall]').disabled]), [0, true], 'nenhum encontrado');
  },
});
module.exports.push({
  name: 'M10: sem "Mover para…" por linha; marcar caixas só atualiza a barra (a lista não é redesenhada) e mantém o destino escolhido',
  fn: async ({ open }) => {
    const { base, H, setSel, eq } = require('./lib');
    const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0; s.hor.push(H({ id: '2', apelido: 'Turno' }));
    s.fun.push({ mat: '3', nome: 'Pedro', h: '1' }, { mat: '4', nome: 'Paulo', h: '1' });
    const { p } = await open({ state: s });
    eq(await p.evaluate(() => document.querySelectorAll('#c1 .fr select').length), 0, 'sem seletor por linha');
    await p.evaluate(() => { window.__r = document.querySelector('#c1 .fr'); });
    await p.locator('#c1 .fr .sk').nth(0).click();
    await setSel(p, '#mvs0', '2');
    await p.locator('#c1 .fr .sk').nth(2).click();
    eq(await p.evaluate(() => [window.__r === document.querySelector('#c1 .fr'), document.querySelector('.sbar b').textContent, document.querySelector('#mvs0').value]), [true, '2 selecionado(s)', '2'], 'barra atualizada sem redesenhar a lista');
    await p.click('[data-a=mvsel][data-i="0"]');
    eq(await p.evaluate(() => S.fun.filter(f => f.h == '2').map(f => f.nome)), ['Maria Conceição', 'Pedro'], 'movidos em lote');
    await p.click('[data-l=selall]');
    eq(await p.evaluate(() => [SEL.size, document.querySelectorAll('#c1 .fr .sk:checked').length, document.querySelector('.sbar b').textContent]), [2, 2, '2 selecionado(s)'], 'selecionar todos');
    await p.click('[data-l=selall]');
    eq(await p.evaluate(() => [SEL.size, !!document.querySelector('.sbar')]), [0, false], 'desmarcar todos some com a barra');
  },
});
