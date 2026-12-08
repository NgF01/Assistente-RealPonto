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

// M6: estados corrompidos. Nenhum erro de JS; dados aproveitáveis são mantidos; o original vai para e52b_bak.
const navegaTudo = p => p.evaluate(() => { for (const g of [0, 1, 2]) show(g); S.hor.forEach((h, i) => { S.act = i; for (const pg of [1, 2, 3]) { h.pg = pg; rs(1) } }); show(2); return true; });
module.exports.push(
  {
    name: 'M6: tipos errados são convertidos; navegar por tudo não dá erro e os incompletos bloqueiam',
    fn: async ({ open }) => {
      const s = base();
      s.max = 99; s.done = 'x'; s.act = 7;
      s.emp.empresa = 123; s.emp.resp = ['Ana']; s.emp.sis = 'xyz'; s.emp.bh = 'Talvez';
      s.hor[0].dias = 'TTTTTFF'; s.hor[0].ov = { 9: { ent: '08:00' }, abc: 1, 4: 'x' }; s.hor[0].pg = 'a'; s.hor[0].fech = 5; s.hor[0].hx = null;
      s.fun = [{ mat: 123, nome: 'Maria', h: 1 }, { mat: '0456', nome: null, h: '1' }, null, 7, { mat: '9', nome: { a: 1 }, h: '1' }];
      const { p, errs } = await open({ state: s });
      eq(await p.evaluate(() => [S.max, S.done, S.act, S.emp.empresa, S.emp.resp, S.emp.sis, S.emp.bh]), [2, 0, null, '123', '', '', ''], 'empresa e etapas');
      eq(await p.evaluate(() => [S.hor[0].dias, S.hor[0].ov, S.hor[0].pg, S.hor[0].fech, S.hor[0].hx]), [['T', 'T', 'T', 'T', 'T', 'F', 'F'], {}, 1, '03:00', 'padrao'], 'horário');
      eq(await p.evaluate(() => S.fun.map(f => [f.mat, f.nome, f.h])), [['123', 'Maria', '1'], ['0456', '', '1'], ['9', '', '1']], 'funcionários');
      assert(await p.evaluate(() => !!localStorage.getItem('e52b_bak')), 'cópia do original em e52b_bak');
      await navegaTudo(p);
      eq(await p.evaluate(() => check(1)), '2 funcionário(s) sem matrícula ou sem nome (Horário 1). A matrícula e o nome são obrigatórios: complete no passo 3 do horário.', 'bloqueia os sem nome');
      eq(errs, [], 'sem erros');
    },
  },
  {
    name: 'M6: dias com valor inválido viram folga; horário com campos de hora inválidos fica incompleto',
    fn: async ({ open }) => {
      const s = base(); s.hor[0].dias = ['T', 'T', 'X', 'T', 'T', 'F', 7]; s.hor.push(H({ id: '2', ent: 800, sai: '25:00', p1: '12:5' })); s.fun.push({ mat: '7', nome: 'Zé', h: '2' });
      const { p, errs } = await open({ state: s });
      eq(await p.evaluate(() => [S.hor[0].dias, S.hor[1].ent, S.hor[1].sai, S.hor[1].p1]), [['T', 'T', 'F', 'T', 'T', 'F', 'F'], '', '', ''], 'normalizado');
      await navegaTudo(p);
      eq(await p.evaluate(() => check(1).slice(0, 27)), 'Falta concluir o Horário 2.', 'horário 2 bloqueia');
      eq(errs, [], 'sem erros');
    },
  },
  {
    name: 'M6: ids de horário repetidos são renumerados; funcionários ficam no primeiro',
    fn: async ({ open }) => {
      const s = base(); s.hor.push(H({ id: '1', apelido: 'Cópia' })); s.fun.push({ mat: '5', nome: 'Rui', h: '1' });
      const { p, errs } = await open({ state: s });
      eq(await p.evaluate(() => [S.hor.map(h => h.id + ' ' + h.apelido), S.fun.map(f => f.h)]), [['1 Administrativo', '2 Cópia'], ['1', '1', '1']], 'ids');
      await navegaTudo(p);
      eq(errs, [], 'sem erros');
    },
  },
  {
    name: 'M6: lista de horários vazia mantém empresa e funcionários',
    fn: async ({ open }) => {
      const s = base(); s.hor = [];
      const { p } = await open({ state: s });
      eq(await p.evaluate(() => [S.emp.empresa, S.hor.length, S.hor[0].id, S.fun.map(f => f.nome)]), ['Ação & Cia Ltda', 1, '1', ['Maria Conceição', 'João Ávila']], 'mantido');
      eq(await p.evaluate(() => JSON.parse(localStorage.getItem('e52b_bak')).hor), [], 'cópia do original');
    },
  },
  {
    name: 'M6: JSON inválido começa do zero e guarda o texto original',
    fn: async ({ open }) => {
      const { p, errs } = await open({ state: '{"emp":{"empresa":"X"' });
      eq(await p.evaluate(() => [S.max, S.hor.length, localStorage.getItem('e52b_bak')]), [0, 1, '{"emp":{"empresa":"X"'], 'zerado com cópia');
      eq(errs, [], 'sem erros');
    },
  },
  {
    name: 'M6: funcionário sem horário aparece na etapa Horários, bloqueia gerar e pode ser atribuído',
    fn: async ({ open }) => {
      const { setSel } = require('./lib');
      const s = base(); s.fun.push({ mat: '77', nome: 'Órfão Silva', h: '9' });
      const { p, errs } = await open({ state: s });
      eq(await p.evaluate(() => check(1)), '1 funcionário(s) sem horário: Órfão Silva. Escolha o horário de cada um no aviso da etapa Horários.', 'check(1)');
      await p.click('[data-g="1"]');
      assert((await p.locator('#orf').innerText()).includes('Órfão Silva'), 'aviso na etapa Horários');
      await setSel(p, '#orf select', '1');
      eq(await p.evaluate(() => [S.fun.find(f => f.mat == '77').h, !!document.querySelector('#orf'), check(1)]), ['1', false, ''], 'atribuído');
      eq(errs, [], 'sem erros');
    },
  },
);
module.exports.push({
  name: 'M6: estado sem defeito não gera cópia e52b_bak; remover funcionário sem horário pelo aviso',
  fn: async ({ open }) => {
    const { p, errs } = await open({ state: base() });
    eq(await p.evaluate(() => localStorage.getItem('e52b_bak')), null, 'sem cópia');
    const s = base(); s.fun.push({ mat: '77', nome: 'Órfão Silva', h: '9' });
    const o = await open({ state: s });
    await o.p.click('[data-g="1"]'); await o.p.click('#orf [data-a=rf]');
    eq(await o.p.evaluate(() => [S.fun.length, !!document.querySelector('#orf'), check(1)]), [2, false, ''], 'removido');
    eq([...errs, ...o.errs], [], 'sem erros');
  },
});
