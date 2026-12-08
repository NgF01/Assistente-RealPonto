// Material de apoio: no fonte, links para a pasta materiais/; no build, PDFs embutidos abertos por blob.
const { assert, eq } = require('./lib');

module.exports = [
  {
    name: 'material de apoio abre os 4 sistemas (no build: visualizador e download do PDF embutido)',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: { max: 0, emp: { empresa: 'X', sis: 'iponto' }, hor: [{}], fun: [{}] } });
      await p.click('#pdf');
      eq(await p.locator('#mg .mc').count(), 4, '4 cartões');
      eq(await p.locator('#mg .mc.me').innerText().then(t => t.split('\n')[0]), 'iPonto Plus', 'sistema do cliente destacado');
      const build = await p.evaluate(() => !!document.querySelector('#pdfd-rhid'));
      if (!build) { eq(await p.locator('#mg a.mc >> nth=0').getAttribute('href'), 'materiais/Material_de_apoio-rhid.pdf', 'link no fonte'); return; }
      for (const id of ['rhid', 'iponto', 'sof', 'srh']) {
        await p.click(`[data-pdf=${id}]`);
        assert(await p.isVisible('#vwr'), 'visualizador visível');
        const href = await p.locator('#vwr a.dl').getAttribute('href');
        assert(href.startsWith('blob:'), 'download por blob');
        const head = await p.evaluate(async h => { const b = await (await fetch(h)).arrayBuffer(); return [new TextDecoder().decode(new Uint8Array(b).slice(0, 5)), b.byteLength]; }, href);
        eq(head[0], '%PDF-', 'conteúdo é PDF: ' + id);
        assert(head[1] > 100000, 'PDF com tamanho plausível');
        await p.click('#vbk');
      }
    },
  },
];
