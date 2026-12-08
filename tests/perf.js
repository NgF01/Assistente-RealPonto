// Mede o tempo de ações na lista com N funcionários (padrão 600). Uso: node tests/perf.js [--html arquivo]
const L = require('./lib');
const N = +(process.env.N || 600);
(async () => {
  const html = process.argv.includes('--html') ? process.argv[process.argv.indexOf('--html') + 1] : undefined;
  for (const vp of ['desktop', 'mobile']) {
    const s = L.base(); s.max = 1; s.hor[0] = L.H({ fin: false, pg: 3 }); s.act = 0; s.hor.push(L.H({ id: '2' }));
    s.fun = Array.from({ length: N }, (_, i) => ({ mat: String(1000 + i), nome: 'Funcionário ' + i, h: '1' }));
    const { p, errs } = await L.open(vp, { state: s, html });
    const r = await p.evaluate(async () => {
      const t = async f => { const a = performance.now(); f(); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - a); };
      const ck = () => document.querySelectorAll('#c1 .sk');
      const out = {};
      out.marcar1 = await t(() => ck()[5].click());
      out.marcar2 = await t(() => ck()[300].click());
      out.todos = await t(() => document.querySelector('[data-l=selall]').click());
      out.desmarcarTodos = await t(() => document.querySelector('[data-l=selall]').click());
      out.render = await t(() => rs(1));
      return out;
    });
    console.log(vp.padEnd(8), JSON.stringify(r), errs.length ? 'ERROS: ' + errs.join(' | ') : '');
  }
  await L.closeBrowser();
})();
