// Layout responsivo: redesenho só quando o modo (celular/desktop) realmente muda.
const { base, H, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'evento de mudança de tela sem troca de modo não apaga mensagens nem redesenha',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2, hx: 'alterar', hx1: '40' }); s.act = 0;
      const { p } = await open({ state: s });
      await p.click('[data-a=wn][data-i="0"]');
      await p.evaluate(() => MQ.dispatchEvent(new Event('change'))); // evento sem mudança real de modo
      assert((await p.locator('#wm0').innerText()).includes('entre 50% e 300%'), 'mensagem continua');
      await p.setViewportSize({ width: 700, height: 800 }); await p.waitForTimeout(100);
      eq(await p.evaluate(() => document.querySelectorAll('.sec.on').length), 1, 'ao cruzar 820px vira modo celular (1 seção)');
    },
  },
];
module.exports.push({
  name: '25b: o seletor "Quantos horários" fica abaixo da pergunta, sem dividir a linha com o fim do texto',
  fn: async ({ open, vp }) => {
    const s = base(); s.max = 1;
    const { p } = await open({ state: s });
    const r = await p.evaluate(() => {
      const l = document.querySelector('#c1 .qc label'), t = document.createRange(); t.selectNodeContents(l.firstChild);
      const sel = l.querySelector('select'), c = sel.closest('.cs') || sel, a = t.getBoundingClientRect(), b = c.getBoundingClientRect(), q = l.getBoundingClientRect();
      return { custom: !!sel.closest('.cs'), abaixo: b.top >= a.bottom - 1, esquerda: Math.abs(b.left - q.left) < 2, largura: Math.round(b.width) };
    });
    eq([r.custom, r.abaixo, r.esquerda, r.largura <= 120], [vp == 'desktop', true, true, true], 'controle abaixo do texto, alinhado à esquerda, até 120 px: ' + JSON.stringify(r));
  },
});
