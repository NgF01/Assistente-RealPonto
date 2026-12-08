// M7: "Salvar cópia em PDF" imprime o Conferir, com os funcionários de cada horário visíveis.
const { base, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M7: na impressão aparece só o Conferir, com as listas de funcionários abertas; depois volta ao normal',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => { window.print = () => {}; show(2); });
      await p.emulateMedia({ media: 'print' });
      await p.evaluate(() => dispatchEvent(new Event('beforeprint')));
      const r = await p.evaluate(() => ({ vis: ['#s0', '#s1', '#s2'].map(s => getComputedStyle(document.querySelector(s)).display !== 'none'), txt: document.body.innerText, btn: [...document.querySelectorAll('#s2 button')].some(b => b.offsetParent) }));
      eq(r.vis, [false, false, true], 'só a etapa Conferir');
      for (const t of ['Horário 1', 'Maria Conceição', 'João Ávila', '0123']) assert(r.txt.includes(t), 'texto impresso sem: ' + t);
      assert(!r.btn, 'botões não são impressos');
      await p.evaluate(() => dispatchEvent(new Event('afterprint'))); await p.emulateMedia({ media: 'screen' });
      eq(await p.evaluate(() => [...document.querySelectorAll('#s2 details')].map(d => d.open)), [false], 'lista volta a ficar recolhida');
    },
  },
];
module.exports.push({
  name: 'M7: durante a impressão a troca de largura não redesenha (lista e mensagem "Arquivo gerado" ficam); animações desligadas',
  fn: async ({ open, vp }) => {
    const { VP } = require('./lib');
    const { p } = await open({ state: base() });
    await p.evaluate(() => { show(2); document.querySelector('#done').innerHTML = '<div class="ok" id="mk">Arquivo gerado!</div>'; });
    await p.emulateMedia({ media: 'print' });
    await p.evaluate(() => dispatchEvent(new Event('beforeprint')));
    eq(await p.evaluate(() => [...document.querySelectorAll('#s2 *')].filter(e => getComputedStyle(e).animationName !== 'none').length), 0, 'sem animação na impressão');
    // a página A4 tem cerca de 794px: no desktop isso cruza o limite de 820px do modo celular
    await p.setViewportSize({ width: 794, height: 1123 }); await p.waitForTimeout(100);
    eq(await p.evaluate(() => [!!document.querySelector('#mk'), [...document.querySelectorAll('#s2 details')].every(d => d.open)]), [true, true], 'nada redesenhado durante a impressão');
    await p.evaluate(() => dispatchEvent(new Event('afterprint'))); await p.emulateMedia({ media: 'screen' });
    await p.setViewportSize(VP[vp].viewport); await p.waitForTimeout(100);
    eq(await p.evaluate(() => [MQ.matches, MQL]), [vp === 'mobile', vp === 'mobile'], 'modo coerente depois da impressão');
  },
});
