// Sem emojis na interface: texto visível (fora de script/style) e rótulos (aria-label, title, placeholder, alt) de todas as etapas, dos 3 passos do horário,
// do material de apoio e, no build, do visualizador de PDF. Usa a propriedade Unicode Emoji (sem ASCII, ©, ® e ™).
const { base, H, eq } = require('./lib');

module.exports = [
  {
    name: 'nenhum emoji na interface: etapas, passos do horário, material de apoio e (no build) visualizador',
    fn: async ({ open }) => {
      const s = base(); s.hor[0] = H({ fin: false }); s.act = 0;
      const { p } = await open({ state: s });
      const txt = () => p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('script,style,template,noscript') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }); let t = ''; while (w.nextNode()) t += w.currentNode.nodeValue + ' '; return t + [...document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')].map(e => ['aria-label', 'title', 'placeholder', 'alt'].map(a => e.getAttribute(a) || '').join(' ')).join(' '); });
      let all = '';
      for (const pg of [1, 2, 3]) { await p.evaluate(pg => { S.hor[0].pg = pg; show(1); rs(1); }, pg); all += await txt(); }
      await p.evaluate(() => show(0)); all += await txt();
      await p.evaluate(() => { Object.assign(S.hor[0], { fin: true, pg: 1 }); S.act = null; show(2); rs(2); }); all += await txt();
      await p.click('#pdf'); await p.waitForTimeout(60); all += await txt();
      if (await p.evaluate(() => !!document.querySelector('#pdfd-rhid'))) { await p.click('[data-pdf=rhid]'); await p.waitForTimeout(60); all += await txt(); }
      const m = [...all.matchAll(/(?![\x00-\x7F©®™])\p{Emoji}/gu)].map(x => x[0] + ' U+' + x[0].codePointAt(0).toString(16).toUpperCase());
      eq([...new Set(m)], [], 'emojis encontrados');
    },
  },
];
