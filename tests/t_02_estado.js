// Estado salvo no localStorage: persistência, migração de versões antigas e dados corrompidos.
const { base, H, fillB, download, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'o que foi digitado continua lá depois de recarregar',
    fn: async ({ open }) => {
      const { p } = await open();
      await p.click('#go1'); await p.click('#go2');
      await fillB(p, 'input[data-l=e][data-k=empresa]', 'Padaria São João');
      await p.reload(); await p.waitForTimeout(150);
      eq(await p.inputValue('input[data-l=e][data-k=empresa]'), 'Padaria São João', 'empresa após recarregar');
    },
  },
  {
    name: 'migração: ids antigos não numéricos e sistema "outro"',
    fn: async ({ open }) => {
      const s = base(); s.hor = [H({ id: 'a' }), H({ id: 'b', apelido: 'Turno' })]; s.fun = [{ mat: '1', nome: 'A', h: 'a' }, { mat: '2', nome: 'B', h: 'b' }]; s.emp.sis = 'outro';
      const { p } = await open({ state: s });
      eq(await p.evaluate(() => [S.hor.map(h => h.id), S.fun.map(f => f.h), S.emp.sis]), [['1', '2'], ['1', '2'], ''], 'ids migrados');
    },
  },
];
