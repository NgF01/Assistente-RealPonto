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
