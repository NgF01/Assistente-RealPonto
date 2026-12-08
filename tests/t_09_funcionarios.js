// C5: matrícula e nome obrigatórios; "0123" e "123" são a mesma matrícula.
const { base, H, fillB, download, readXlsx, assert, eq } = require('./lib');
const wiz3 = () => { const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0; return s; };

module.exports = [
  {
    name: 'C5: adicionar sem matrícula é recusado',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      await fillB(p, '#fn0', 'Pedro Sem Matrícula');
      await p.click('[data-a=addfn][data-i="0"]');
      eq(await p.locator('#fe0').innerText(), 'Informe a matrícula (obrigatória).', 'mensagem');
      eq(await p.evaluate(() => S.fun.length), 2, 'não adicionou');
    },
  },
  {
    name: 'C5: "123" é recusada quando "0123" já existe (e vice-versa na edição)',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      await fillB(p, '#fm0', '123'); await fillB(p, '#fn0', 'Outra Maria');
      await p.click('[data-a=addfn][data-i="0"]');
      assert((await p.locator('#fe0').innerText()).startsWith('A matrícula 123 já está cadastrada (Maria Conceição'), 'mensagem de duplicada');
      eq(await p.evaluate(() => [mkey('0123') === mkey('123'), mkey(' 00A1 ') === mkey('a1'), mkey('0'), mkey('000')]), [true, true, '0', '0'], 'normalização');
      await fillB(p, '#fm0', ''); await fillB(p, '#fn0', '');
      await fillB(p, '.fr .fm >> nth=1', '00123');
      assert(await p.locator('.fr .fm >> nth=1').evaluate(e => e.classList.contains('bad')), 'campo marcado');
      await p.click('[data-a=wf][data-i="0"]');
      const m = await p.locator('#wm0').innerText();
      assert(m.includes('Há matrícula repetida: 00123'), 'não conclui com duplicada: ' + m);
    },
  },
  {
    name: 'C5: funcionário sem nome (ou sem matrícula) bloqueia concluir e gerar',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      await fillB(p, '.fr .fnm >> nth=0', '');
      assert(await p.locator('.fr .fnm >> nth=0').evaluate(e => e.classList.contains('bad')), 'nome vazio marcado');
      await p.click('[data-a=wf][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'Complete a matrícula e o nome nos campos em vermelho da lista acima.', 'não conclui');
      const s = base(); s.fun.push({ mat: '003', nome: '', h: '1' }, { mat: '', nome: 'Sem Mat', h: '1' });
      const o = await open({ state: s });
      eq(await download(o.p, () => o.p.click('[data-a=gen]')), null, 'não gera');
      assert((await o.p.locator('#done .msg').innerText()).includes('2 funcionário(s) sem matrícula ou sem nome (Horário 1)'), 'mensagem ao gerar');
    },
  },
  {
    name: 'C5: com todos completos, o xlsx traz todos os funcionários do Conferir',
    fn: async ({ open }) => {
      const s = base(); s.fun.push({ mat: '003', nome: 'Carla', h: '1' });
      const { p } = await open({ state: s });
      const n = await p.locator('.stats div >> nth=1').innerText();
      const x = await download(p, () => p.click('[data-a=gen]'));
      const fn = readXlsx(x.file).data['Funcionários'];
      eq([n.split('\n')[0], fn.filter(r => /^\d/.test(r[0] || '')).length], ['3', 3], 'Conferir e xlsx batem');
    },
  },
];
