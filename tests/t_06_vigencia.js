// C3: a vigência dos horários acompanha a data de início da empresa, exceto quando o horário tem data própria.
const { base, H, fillB, download, readXlsx, assert, eq } = require('./lib');
const row = (sh, k) => sh.find(r => r[0] === k);

module.exports = [
  {
    name: 'C3: mudar a data de início atualiza horários, xlsx e o limite semanal usado',
    fn: async ({ open }) => {
      const s = base(); s.emp.inicio = s.vig = '2026-12-01'; s.hor[0] = H({ vig: '2026-12-01', sai: '17:36' }); // 43h/semana
      const { p } = await open({ state: s });
      await p.click('#stp a[data-g="0"]');
      await fillB(p, 'input[data-l=e][data-k=inicio]', '20/12/2026');
      eq(await p.evaluate(() => [S.vig, S.hor[0].vig, S.hor[0].vigP]), ['2026-12-20', '2026-12-20', false], 'estado');
      await p.click('#stp a[data-g="2"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      const X = readXlsx(x.file);
      eq(row(X.data['Cliente'], 'Horários valem a partir de')[2], '20/12/2026', 'xlsx: vigência geral');
      eq(X.data['Funcionários'].filter(r => /^0/.test(r[0] || '')).map(r => r[3]), ['20/12/2026', '20/12/2026'], 'xlsx: a partir de');
      await p.click('[data-a=fimx]');
      await p.click('[data-a=edh]');
      assert((await p.locator('#pv0').innerText()).includes('acima do limite de 42h'), 'limite de 42h aplicado');
    },
  },
  {
    name: 'C3: horário com data própria mantém a data; o link volta a seguir a empresa',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0;
      const { p } = await open({ state: s });
      await fillB(p, 'input[data-l=h][data-k=vig]', '10/01/2027');
      assert((await p.locator('#vgn0').innerText()).includes('Data própria'), 'aviso de data própria');
      await p.evaluate(() => { S.emp.inicio = '2026-12-20'; syncVig(); });
      eq(await p.evaluate(() => [S.vig, S.hor[0].vig, S.hor[0].vigP]), ['2026-12-20', '2027-01-10', true], 'mantém data própria');
      await p.click('[data-a=vigr]');
      eq(await p.evaluate(() => [S.hor[0].vig, S.hor[0].vigP]), ['2026-12-20', false], 'voltou a seguir');
      eq(await p.inputValue('input[data-l=h][data-k=vig]'), '20/12/2026', 'campo atualizado (mostra dd/mm/aaaa)');
    },
  },
  {
    name: 'C3: estado antigo: data igual à vigência antiga segue a empresa, diferente vira data própria',
    fn: async ({ open }) => {
      const s = base(); s.emp.inicio = '2026-12-20'; s.vig = '2026-12-01';
      s.hor = [H({ id: '1', vig: '2026-12-01' }), H({ id: '2', vig: '2027-02-01' })]; s.hor.forEach(h => delete h.vigP);
      const { p } = await open({ state: s });
      eq(await p.evaluate(() => S.hor.map(h => [h.vig, h.vigP])), [['2026-12-20', false], ['2027-02-01', true]], 'migração');
    },
  },
];
