// M8: campos do CSV que o Excel leria como fórmula recebem um apóstrofo; o xlsx mantém o texto original.
const { base, download, readCsv, readXlsx, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M8: =, +, -, @ no início viram texto no CSV; aspas e ; continuam escapados; xlsx inalterado',
    fn: async ({ open }) => {
      const s = base();
      s.fun = [{ mat: '1', nome: '=HYPERLINK("http://x";"clique")', h: '1' }, { mat: '2', nome: '+55 Ana', h: '1' }, { mat: '3', nome: '-Maria', h: '1' }, { mat: '4', nome: '@Zé', h: '1' }, { mat: '5', nome: 'João = Silva', h: '1' }];
      s.hor[0].apelido = '=1+1';
      const { p } = await open({ state: s });
      await p.evaluate(() => show(2));
      const c = await download(p, () => p.evaluate(() => csv()));
      assert(c, 'csv não foi baixado');
      const C = readCsv(c.file);
      eq(C.rows.slice(1).map(r => [r[0], r[1], r[3]]), [
        ['1', `'=HYPERLINK("http://x";"clique")`, `'=1+1`], ['2', `'+55 Ana`, `'=1+1`], ['3', `'-Maria`, `'=1+1`], ['4', `'@Zé`, `'=1+1`], ['5', 'João = Silva', `'=1+1`]], 'campos protegidos');
      assert(C.text.includes(`"'=HYPERLINK(""http://x"";""clique"")"`), 'aspas escapadas');
      const x = await download(p, () => p.evaluate(() => gen()));
      const fn = readXlsx(x.file).data['Funcionários'];
      assert(fn.some(r => r[1] === '=HYPERLINK("http://x";"clique")'), 'xlsx mantém o nome original');
    },
  },
];
