// Itens baixos: B1 (quantidade de horários), B3 (xlsx com caracteres de controle e altura de linha).
const { base, H, setSel, download, readXlsx, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'B1: seletor mostra a quantidade real (11); reduzir bloqueado explica o motivo',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; for (let k = 2; k <= 11; k++) s.hor.push(H({ id: String(k) }));
      const { p } = await open({ state: s });
      eq(await p.evaluate(() => document.querySelector('select[data-k=qtd]').value), '11', 'mostra 11');
      const s2 = base(); s2.max = 1; s2.hor.push(H({ id: '2', apelido: 'Turno' }), Object.assign(H({ id: '3' }), { ent: '', p1: '', p2: '', sai: '', fin: false }));
      s2.fun.push({ mat: '9', nome: 'Zeca', h: '2' });
      const o = await open({ state: s2 });
      await setSel(o.p, 'select[data-k=qtd]', '1');
      eq(await o.p.evaluate(() => [S.hor.length, document.querySelector('select[data-k=qtd]').value]), [2, '2'], 'removeu só o vazio');
      eq(await o.p.locator('#qmsg').innerText(), 'Não foi possível reduzir para 1: o Horário 2 (Turno) já tem a grade preenchida e 1 funcionário(s). Para tirá-lo, use “Remover” nesse horário.', 'mensagem');
      await o.p.evaluate(() => rs(1));
      eq(await o.p.locator('#qmsg').count(), 0, 'mensagem some no próximo redesenho');
    },
  },
];
