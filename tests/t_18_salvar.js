// M11: aviso quando o navegador não grava o progresso.
const { base, fillB, assert, eq } = require('./lib');
const ban = p => p.evaluate(() => { const b = document.querySelector('#svw'); return !!b && !b.hidden; });

module.exports = [
  {
    name: 'M11: armazenamento bloqueado mostra o aviso e o app funciona sem erros',
    fn: async ({ open }) => {
      const { p, errs } = await open({ noLS: true });
      await p.waitForTimeout(50);
      eq(await ban(p), true, 'aviso visível ao abrir');
      assert((await p.locator('#svw').innerText()).includes('Não feche nem recarregue'), 'texto do aviso');
      await p.click('#go1'); await p.click('#go2');
      await fillB(p, 'input[data-l=e][data-k=empresa]', 'Padaria');
      eq(await p.evaluate(() => S.emp.empresa), 'Padaria', 'segue funcionando');
      eq(errs, [], 'sem erros');
    },
  },
  {
    name: 'M11: espaço cheio ao gravar mostra o aviso; ao voltar a gravar o aviso some',
    fn: async ({ open }) => {
      const { p, errs } = await open({ state: base() });
      eq(await ban(p), false, 'sem aviso no início');
      await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('cheio', 'QuotaExceededError') }; show(0); });
      await fillB(p, 'input[data-l=e][data-k=resp]', 'Bruno');
      eq(await ban(p), true, 'aviso após falha');
      await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
      await fillB(p, 'input[data-l=e][data-k=resp]', 'Bruna');
      eq(await ban(p), false, 'aviso some');
      eq(await p.evaluate(() => JSON.parse(localStorage.getItem('e52b')).emp.resp), 'Bruna', 'gravado');
      eq(errs, [], 'sem erros');
    },
  },
];
