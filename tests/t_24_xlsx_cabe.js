// Os textos do xlsx cabem nas células: a altura da linha acompanha o texto (quebra por palavra, na largura
// das colunas e na fonte do estilo) e nenhuma palavra fixa é quebrada no meio. Conferido com tests/xlsx_texto.py.
const path = require('path');
const { execFileSync } = require('child_process');
const { base, H, download, assert, eq } = require('./lib');

const cabe = f => JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'xlsx_texto.py'), f], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());

module.exports = [
  {
    name: 'xlsx: o texto de cada célula cabe (tolerâncias, jornada com dias diferentes, 3 folgas, nomes e textos longos)',
    fn: async ({ open }) => {
      const s = base();
      Object.assign(s.emp, {
        empresa: 'Indústria e Comércio de Alimentos Nossa Senhora Aparecida Ltda', resp: 'Maria Aparecida dos Santos Oliveira', contato: 'rh.contato@alimentosaparecida.com.br',
        bh: 'Sim', bhok: true, ac: 'Não sei',
        obs: 'Turno da noite começa às 22:00.\nSábado alternado entre as equipes.\nConfirmar os feriados municipais.',
      });
      s.hor = [
        H({ ov: { 4: { ent: '08:00', p1: '12:00', p2: '13:00', sai: '16:00' } } }),
        H({ id: '2', apelido: 'Turno da manhã com sábado alternado', art58: false, tolE: '10', tolF: '15', limE: '10', limF: '10', hx: 'alterar', hx1: '60', hx2: '100', dias: ['F', 'T', 'T', 'T', 'T', 'E', 'F'] }),
      ];
      s.fun = [{ mat: '0123', nome: 'Maria Aparecida da Conceição dos Santos Oliveira Ferreira', h: '1' }, { mat: '456', nome: 'João Ávila', h: '2' }];
      const { p } = await open({ state: s });
      await p.evaluate(() => show(2));
      const x = await download(p, () => p.evaluate(() => gen()));
      assert(x, 'xlsx não foi baixado');
      eq(cabe(x.file), [], 'células com texto cortado ou palavra quebrada no meio');
    },
  },
  {
    name: 'xlsx: no horário padrão, o texto de cada célula cabe (linha de tolerâncias e cabeçalho de Funcionários)',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => show(2));
      const x = await download(p, () => p.evaluate(() => gen()));
      assert(x, 'xlsx não foi baixado');
      eq(cabe(x.file), [], 'células com texto cortado ou palavra quebrada no meio');
    },
  },
];
