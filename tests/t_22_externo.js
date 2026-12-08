// Sem dependências externas: a página não busca nada fora do próprio arquivo (fontes, folhas de estilo, scripts, imagens).
const { base, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'nada é buscado fora do arquivo: sem link, script, imagem ou fonte externos, e nenhuma requisição a outro endereço',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => { for (const g of [0, 1, 2]) show(g); show(1); S.act = 0; S.hor[0].fin = false; rs(1); show(2); });
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => ({
        ext: performance.getEntriesByType('resource').map(e => e.name).filter(u => !u.startsWith(location.origin) && !/^(data|blob):/.test(u)),
        fonts: [...document.fonts].map(f => f.family),
        refs: [...document.querySelectorAll('[src],[href]')].map(e => e.getAttribute('src') || e.getAttribute('href')).filter(u => /^(https?:)?\/\//i.test(u) && !/^#/.test(u)),
        css: [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(x => x.cssText) } catch (e) { return ['folha inacessível: ' + s.href] } }).filter(t => /@import|url\(\s*["']?(https?:)?\/\//i.test(t)),
      }));
      eq(r.ext, [], 'requisições a outro endereço');
      eq(r.fonts, [], 'fontes da web');
      eq(r.refs, [], 'src/href externos');
      eq(r.css, [], 'CSS com @import ou url() externos');
      assert(await p.evaluate(() => !/googleapis|gstatic/.test(document.documentElement.outerHTML)), 'menção ao Google Fonts');
    },
  },
];
