// C1: ordem entrada → pausa → saída, virada da meia-noite e cargas.
const { base, H, fillB, download, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'C1: regras de ordem e cálculo de carga (inclui noturno)',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(() => {
        const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o); const c = calc(h); return [!!hSeq(h), hm(c.d), hm(c.w)]; };
        return {
          comercial: t({}),
          invertida: t({ p1: '13:00', p2: '12:00' }),
          aposSaida: t({ p1: '18:00', p2: '19:00', sai: '17:00' }),
          iguais: t({ sai: '08:00' }),
          pausaNaEntrada: t({ p1: '08:00', p2: '09:00' }),
          noturno: t({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24' }),
          pausaMeiaNoite: t({ ent: '18:00', p1: '23:30', p2: '00:30', sai: '03:24' }),
          semPausaNoite: t({ ent: '22:00', sai: '04:00', semPausa: true }),
          hmNeg: hm(-90),
        };
      });
      // noturnos com a hora noturna reduzida (cada 52min30s entre 22h e 5h vale 1h; detalhes em t_25_noturna):
      // noturno 504 + 360/7 = 555,43; pausa na meia-noite 504 + 264/7 = 541,71; sem pausa 360 + 360/7 = 411,43
      eq(r, { comercial: [false, '08:24', '42:00'], invertida: [true, '-13:36', '-68:00'], aposSaida: [true, '08:00', '40:00'], iguais: [true, '-01:00', '-05:00'], pausaNaEntrada: [true, '08:24', '42:00'], noturno: [false, '09:15', '46:15'], pausaMeiaNoite: [false, '09:02', '45:10'], semPausaNoite: [false, '06:51', '34:15'], hmNeg: '-01:30' }, 'resultado');
    },
  },
  {
    name: 'C1: pausa invertida não avança no passo 1 e mostra o motivo',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0].fin = false; s.act = 0;
      const { p } = await open({ state: s });
      await fillB(p, 'input.ce[data-d="0"][data-k=p1]', '13:00'); // pausa invertida na segunda (Saída 1 depois da Entrada 2)
      await fillB(p, 'input.ce[data-d="0"][data-k=p2]', '12:00');
      assert((await p.locator('#pv0 .msg').innerText()).includes('A pausa precisa ficar entre'), 'aviso na prévia');
      await p.click('[data-a=wn][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'Corrija o horário indicado em vermelho embaixo da grade.', 'mensagem ao avançar');
      eq(await p.evaluate(() => S.hor[0].pg), 1, 'continua no passo 1');
    },
  },
  {
    name: 'C1: dia diferente com pausa depois da saída bloqueia e cita o dia',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0].fin = false; s.act = 0;
      const { p } = await open({ state: s });
      await fillB(p, 'input.ce[data-d="4"][data-k=sai]', '11:00');
      await p.click('[data-a=wn][data-i="0"]');
      const m = await p.locator('#pv0 .msg').innerText();
      assert(m.startsWith('Sexta-feira: A pausa precisa'), 'mensagem: ' + m);
    },
  },
  {
    name: 'C1: estado salvo com pausa invertida não gera arquivo',
    fn: async ({ open }) => {
      const s = base(); s.hor[0] = H({ p1: '13:00', p2: '12:00' });
      const { p } = await open({ state: s });
      eq(await download(p, () => p.click('[data-a=gen]')), null, 'não pode baixar');
      assert((await p.locator('#done .msg').innerText()).includes('Horário 1: Segunda-feira: A pausa precisa'), 'mensagem (com o dia da grade)');
    },
  },
];
module.exports.push({
  name: 'pausa: avisos do art. 71 (sem bloquear)',
  fn: async ({ open }) => {
    const { p } = await open({ state: { ...require('./lib').base() } });
    const r = await p.evaluate(() => {
      const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o); return pauseWarn(h, calc(h)).replace(/<[^>]+>/g, '|').split('|').filter(x => x.trim()).map(x => x.slice(0, 22)); };
      return { ok: t({}), curta: t({ p2: '12:30' }), semPausa7h: t({ semPausa: true, sai: '15:00' }), cincoH: t({ semPausa: true, sai: '13:00' }), cincoH10min: t({ p1: '10:00', p2: '10:10', sai: '13:10' }), longa: t({ p1: '11:00', p2: '13:30', sai: '18:30' }) };
    });
    require('./lib').eq(r, { ok: [], curta: ['Jornadas acima de 6h d'], semPausa7h: ['Jornada acima de 6h se'], cincoH: ['Jornadas acima de 4h e'], cincoH10min: ['Jornadas acima de 4h e'], longa: ['Pausa acima de 2h só é'] }, 'avisos');
  },
});
