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
