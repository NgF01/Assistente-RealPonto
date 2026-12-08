// M12: acessibilidade (teclado, papéis ARIA, foco).
const { base, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M12a: stepper alcançável pelo Tab, com etapa atual/bloqueada anunciada, e Enter/Espaço navegam',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1;
      const { p } = await open({ state: s });
      await p.evaluate(() => { window.__go = []; const o = window.show; window.show = i => { __go.push(i); return o(i) }; });
      eq(await p.evaluate(() => [...document.querySelectorAll('#stp a[data-g]')].map(a => [a.getAttribute('role'), a.tabIndex, a.getAttribute('aria-label'), a.getAttribute('aria-current'), a.getAttribute('aria-disabled')])),
        [['button', 0, 'Etapa 1: Empresa, concluída', null, null], ['button', 0, 'Etapa 2: Horários', 'step', null], ['button', -1, 'Etapa 3: Conferir, bloqueada', null, 'true']], 'atributos');
      // Tab a partir do início chega ao item "Empresa" do stepper
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      let ok = false;
      for (let k = 0; k < 40 && !ok; k++) { await p.keyboard.press('Tab'); ok = await p.evaluate(() => document.activeElement.matches('#stp a[data-g="0"]')); }
      assert(ok, 'Tab não chegou ao stepper');
      await p.keyboard.press('Enter');
      await p.evaluate(() => { const a = document.querySelector('#stp a[data-g="1"]'); a.focus(); });
      await p.keyboard.press(' ');
      eq(await p.evaluate(() => __go), [0, 1], 'Enter e Espaço navegam');
    },
  },
];
module.exports.push({
  name: 'M12b: seletor customizado com nome do campo, listbox/option, setas, Enter e Escape',
  vp: ['desktop'],
  fn: async ({ open }) => {
    const { p } = await open({ state: base() });
    await p.evaluate(() => show(0)); await p.waitForTimeout(80);
    const B = '.cs:has(select[data-k=sis]) .cs-b';
    const info = () => p.evaluate(B => { const b = document.querySelector(B), l = document.getElementById(b.getAttribute('aria-controls')); return { lab: b.getAttribute('aria-label'), pop: b.getAttribute('aria-haspopup'), exp: b.getAttribute('aria-expanded'), ad: b.getAttribute('aria-activedescendant') && document.getElementById(b.getAttribute('aria-activedescendant')).textContent, role: l.getAttribute('role'), lname: l.getAttribute('aria-label'), opts: [...l.children].map(o => o.getAttribute('role') + (o.getAttribute('aria-selected') == 'true' ? '*' : '')) }; }, B);
    eq(await info(), { lab: 'Qual sistema de ponto você utiliza?: RHiD', pop: 'listbox', exp: 'false', ad: null, role: 'listbox', lname: 'Qual sistema de ponto você utiliza?', opts: ['option', 'option*', 'option', 'option', 'option'] }, 'atributos');
    await p.focus(B); await p.keyboard.press('Enter');
    eq(await info().then(r => [r.exp, r.ad]), ['true', 'RHiD'], 'abre no item atual');
    await p.keyboard.press('ArrowDown');
    eq(await info().then(r => r.ad), 'iPonto Plus', 'seta move o item ativo');
    eq(await p.evaluate(() => S.emp.sis), 'rhid', 'ainda não escolheu');
    await p.keyboard.press('Enter');
    eq(await p.evaluate(() => S.emp.sis), 'iponto', 'Enter escolhe');
    eq((await info()).exp, 'false', 'fecha após escolher');
    await p.focus(B); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape');
    eq([(await info()).exp, await p.evaluate(() => S.emp.sis)], ['false', 'iponto'], 'Escape fecha sem mudar');
  },
});
module.exports.push({
  name: 'M12b: todos os seletores visíveis (empresa, grade, configuração, funcionários) têm nome',
  fn: async ({ open }) => {
    const s = base(); s.hor.push(require('./lib').H({ id: '2' })); s.hor[0].fin = false; s.act = 0;
    const { p } = await open({ state: s });
    const sem = [];
    for (const [g, pg] of [[0, 1], [1, 1], [1, 2], [1, 3]]) {
      await p.evaluate(([g, pg]) => { S.hor[0].pg = pg; show(g); }, [g, pg]); await p.waitForTimeout(80);
      sem.push(...await p.evaluate(() => [...document.querySelectorAll('select, .cs-b')].filter(e => e.offsetParent || (e.tagName == 'SELECT' && !e.classList.contains('cs-n') && e.getClientRects().length)).filter(e => !(e.getAttribute('aria-label') || (e.labels && e.labels.length) || e.closest('label'))).map(e => e.outerHTML.slice(0, 80))));
    }
    eq(sem, [], 'seletores sem nome');
  },
});
