// M1: a virada do dia (fechamento) não pode cair dentro da jornada.
const { base, H, download, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M1: tabela de casos (diurno, noturno, madrugada, dia diferente)',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(() => {
        const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o); return fechErr(h) ? (fechErr(h).includes('Nenhuma') ? 'nenhuma' : 'bloq') : 'ok'; };
        return [
          t({ fech: '03:00' }), t({ fech: '12:00' }),
          t({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '03:00' }), t({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' }),
          t({ ent: '02:00', p1: '06:00', p2: '07:00', sai: '11:24', fech: '03:00' }), t({ ent: '02:00', p1: '06:00', p2: '07:00', sai: '11:24', fech: '12:00' }),
          t({ ent: '03:00', p1: '07:00', p2: '08:00', sai: '12:24', fech: '03:00' }),
          t({ ent: '14:00', p1: '18:00', p2: '19:00', sai: '03:00', fech: '03:00' }),
          t({ ent: '01:00', p1: '06:00', p2: '07:00', sai: '13:00', fech: '03:00' }),
          t({ fech: '03:00', ov: { 4: { ent: '20:00', p1: '23:00', p2: '23:30', sai: '04:00' } } }),
        ];
      });
      eq(r, ['ok', 'bloq', 'bloq', 'ok', 'bloq', 'ok', 'ok', 'bloq', 'nenhuma', 'nenhuma'], 'casos (último: padrão contém 12:00 e a sexta contém 03:00)');
    },
  },
  {
    name: 'M1: noturno com fechamento diurno não avança no passo 2 e não gera',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2, ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '03:00' }); s.act = 0;
      const { p } = await open({ state: s });
      await p.click('[data-a=wn][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'A virada do dia (fechamento às 03:00) cai dentro da jornada, e as marcações seriam divididas em duas linhas do cartão. Escolha o fechamento Noturno (12:00).', 'mensagem');
      await p.click('[data-a=noite][data-i="0"]');
      await p.click('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 3, 'com 12:00 avança');
      const s2 = base(); s2.hor[0] = H({ fech: '12:00' });
      const o = await open({ state: s2 });
      eq(await download(o.p, () => o.p.click('[data-a=gen]')), null, 'estado salvo inválido não gera');
      assert((await o.p.locator('#done .msg').innerText()).includes('Horário 1: A virada do dia (fechamento às 12:00)'), 'mensagem ao gerar');
    },
  },
];
