// Hora noturna reduzida (CLT art. 73, decisão 13b): cada 52min30s trabalhado entre 22h e 5h conta como 1h.
// Vale na carga de cada dia, na semanal, no aviso de limite, no Conferir e no xlsx. A pausa não conta.
// O dia é arredondado ao minuto e a semana soma os dias arredondados. O aviso de pausa (art. 71) segue a hora de relógio.
const { base, H, fillB, setSel, download, readXlsx, assert, eq } = require('./lib');
const path = require('path'), { execFileSync } = require('child_process');

const T3 = { ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' };
const NOTA = 'Inclui a hora noturna reduzida (CLT art. 73): cada 52min30s trabalhado entre 22h e 5h conta como 1h. No relógio, são 42:00 por semana.';
const ACIMA = w => `Atenção: este horário soma ${w} por semana (com hora noturna reduzida), acima do limite de 42h para a vigência a partir de 16/12/2026. Confirme com o seu contador ou jurídico antes de seguir.`;

module.exports = [
  {
    name: 'hora noturna reduzida: tabela de cálculo (dia arredondado ao minuto, semana soma os dias)',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(() => {
        const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o); const c = calc(h); return [hm(c.d), hm(c.w), hm(c.wr), c.nx]; };
        const sp = { semPausa: true, p1: '', p2: '' };
        const sexta = Object.assign({}, S.hor[0], { ov: { 4: { ent: '22:00', p1: '02:00', p2: '03:00', sai: '06:00' } } });
        return {
          comercial: t({}),
          noite7hSemPausa: t({ ent: '22:00', sai: '05:00', ...sp }),
          turno3: t({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24' }),
          turno2: t({ ent: '14:00', p1: '18:00', p2: '19:00', sai: '23:24' }),
          pausaNaMeiaNoite: t({ ent: '18:00', p1: '23:30', p2: '00:30', sai: '03:24' }),
          noite6hSemPausa: t({ ent: '22:00', sai: '04:00', ...sp }),
          saidaDepoisDas5: t({ ent: '21:00', p1: '01:00', p2: '02:00', sai: '06:00' }),
          madrugada: t({ ent: '04:00', p1: '08:00', p2: '09:00', sai: '13:24' }),
          entradaAs5: t({ ent: '05:00', p1: '09:00', p2: '10:00', sai: '14:24' }),
          saidaAs22: t({ ent: '13:00', p1: '17:00', p2: '18:00', sai: '22:00' }),
          umMinuto: t({ ent: '13:00', p1: '17:00', p2: '18:00', sai: '22:01' }),
          quatroMinutos: t({ ent: '13:00', p1: '17:00', p2: '18:00', sai: '22:04' }),
          pausaDentroDaNoite: t({ ent: '18:00', p1: '22:00', p2: '23:00', sai: '03:00' }),
          quase24h: t({ ent: '20:00', sai: '19:59', ...sp }),
          ordemInvalida: t({ ent: '22:00', p1: '03:00', p2: '02:00', sai: '07:24' }),
          folgaEExtra: t({ ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', dias: ['T', 'T', 'T', 'T', 'F', 'E', 'F'] }),
          sextaDiferente: [hm(dur(sexta, 4)), hm(durR(sexta, 4)), hm(dur(sexta, 0)), ...(c => [hm(c.d), hm(c.w), hm(c.wr), c.nx])(calc(sexta))],
        };
      });
      eq(r, {
        comercial: ['08:24', '42:00', '42:00', 0],
        noite7hSemPausa: ['08:00', '40:00', '35:00', 2100], // 7h de relógio, todas noturnas: 420 × 8/7 = 480
        turno3: ['09:15', '46:15', '42:00', 1800], // 360 noturnos: 504 + 51,43 = 555,43
        turno2: ['08:36', '43:00', '42:00', 420], // 22:00–23:24: 84 noturnos, +12
        pausaNaMeiaNoite: ['09:02', '45:10', '42:00', 1320], // 90 + 174 noturnos: 504 + 37,71
        noite6hSemPausa: ['06:51', '34:15', '30:00', 1800], // 360 × 8/7 = 411,43
        saidaDepoisDas5: ['08:51', '44:15', '40:00', 1800], // 22–01 e 02–05: 360 noturnos; 05–06 de relógio
        madrugada: ['08:33', '42:45', '42:00', 300], // 04–05: 60 noturnos, +8,57
        entradaAs5: ['08:24', '42:00', '42:00', 0],
        saidaAs22: ['08:00', '40:00', '40:00', 0],
        umMinuto: ['08:01', '40:05', '40:05', 5], // 481 + 0,14
        quatroMinutos: ['08:05', '40:25', '40:20', 20], // 484 + 0,57 arredonda para 485
        pausaDentroDaNoite: ['08:34', '42:50', '40:00', 1200], // a pausa 22–23 não conta: 240 noturnos
        quase24h: ['24:59', '124:55', '119:55', 2100],
        ordemInvalida: ['-13:36', '-68:00', '-68:00', 0], // bloqueado pela ordem: nada de hora noturna
        folgaEExtra: ['09:15', '37:00', '33:36', 1440], // só os 4 dias de Trabalho
        sextaDiferente: ['07:51', '07:00', '08:24', '08:24', '41:27', '40:36', 360],
      }, 'cálculo');
    },
  },
  {
    name: 'hora noturna reduzida: grade, edição e aviso de limite',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, ...T3 }); s.act = 0;
      const { p } = await open({ state: s });
      const caixa = () => p.evaluate(() => [...document.querySelectorAll('#pv0 .sum.okk, #pv0 .sum.wn')].map(e => e.textContent));
      // o resumo embaixo da grade saiu (pedido: só a grade e os avisos); o total fica na linha da grade e o aviso de limite diz "com hora noturna reduzida"
      eq(await p.evaluate(() => !!document.getElementById('sm0')), false, 'sem o resumo antigo');
      eq(await p.evaluate(() => [0, 1, 2, 3, 4].map(j => document.getElementById('cg0_' + j).textContent)), ['09:15', '09:15', '09:15', '09:15', '09:15'], 'carga de cada dia');
      eq(await p.locator('#tt0').innerText(), '46:15', 'total semanal da grade');
      eq(await caixa(), [ACIMA('46:15')], 'aviso de limite conta a hora noturna reduzida');
      // segunda sai às 06:00: 22–02 e 03–05 noturnos (360), 05–06 de relógio: 420 de relógio, 471 com a redução
      const ce = '#c1 input.ce[data-d="0"][data-k=sai]', tap = q => (vp == 'mobile' ? p.tap(q) : p.click(q));
      await tap(ce);
      await p.keyboard.type('0600');
      eq([await p.locator('#cg0_0').innerText(), await p.locator('#tt0').innerText()], ['07:51', '44:51'], 'segunda e total enquanto se digita');
      eq(await caixa(), [ACIMA('44:51')], 'aviso acompanha a grade');
      // segunda de volta às 07:24
      await p.keyboard.press('Tab'); await p.waitForTimeout(600);
      if (vp == 'mobile') await p.waitForTimeout(400);
      await tap(ce); await p.keyboard.type('0724'); await p.keyboard.press('Tab');
      eq([await p.locator('#cg0_0').innerText(), await p.locator('#tt0').innerText()], ['09:15', '46:15'], 'segunda de volta');
      // modelo pronto Comercial (sem minuto noturno): tudo certo, sem a menção à hora noturna
      await setSel(p, 'select[data-k=mod]', '0'); await p.waitForTimeout(150);
      eq([await p.locator('#tt0').innerText(), await caixa()], ['42:00', ['Tudo certo com o cadastro deste horário: 42:00 por semana, dentro do limite de 42h para a vigência a partir de 16/12/2026.']], 'sem hora noturna: texto de sempre');
    },
  },
  {
    name: 'hora noturna reduzida: Conferir e xlsx (cargas, situação e linha explicativa que cabe na célula)',
    fn: async ({ open }) => {
      const s = base(); s.hor = [H(), H({ id: '2', apelido: 'Noite', ...T3 })]; s.fun.push({ mat: '0789', nome: 'Zé Leão', h: '2' });
      const { p } = await open({ state: s });
      const hc = await p.evaluate(() => [...document.querySelectorAll('#c2 .hc')].map(e => [e.querySelector('.hi small').textContent, e.querySelector('.mc7 .mtt').textContent, [...e.querySelectorAll('.sum.okk,.sum.wn')].map(x => x.textContent)]));
      eq(hc[0][0].includes('noturna'), false, 'comercial sem menção à hora noturna');
      assert(hc[1][0].includes('09:15 por dia · 46:15 por semana (com hora noturna reduzida) · '), 'resumo do horário noturno no Conferir: ' + hc[1][0]);
      eq(hc[1][1], '09:15', 'segunda do horário noturno no Conferir');
      eq(hc[1][2], [ACIMA('46:15')], 'aviso de limite no Conferir');
      const x = await download(p, () => p.click('[data-a=gen]'));
      assert(x, 'xlsx não foi baixado (acima do limite só avisa)');
      const X = readXlsx(x.file), hq = X.data['Horários criados'], cl = X.data['Cliente'];
      const lab = k => hq.filter(r => r.includes(k));
      eq(lab('Carga diária').map(r => r[5]), ['08:24', '09:15'], 'carga diária');
      eq(lab('Carga semanal').map(r => r[5]), ['42:00', '46:15'], 'carga semanal');
      eq(lab('Situação').map(r => r[5]), ['Dentro do limite', 'ACIMA DO LIMITE: 46:15'], 'situação');
      eq(hq.filter(r => r[0] === 'Segunda-feira').map(r => r[5]), ['08:24', '09:15'], 'carga da segunda');
      eq(lab('Hora noturna').map(r => r[1]), ['Reduzida (CLT art. 73): cada 52min30s trabalhado entre 22h e 5h conta como 1h. As cargas deste horário já incluem a redução, arredondadas ao minuto. No relógio: 42:00 por semana.'], 'linha explicativa só no horário noturno');
      eq(cl.filter(r => ['Administrativo', 'Noite'].includes(r[1])).map(r => [r[1], r[5]]), [['Administrativo', '42:00'], ['Noite', '46:15']], 'resumo da aba Cliente');
      const cabe = JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'xlsx_texto.py'), x.file], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
      eq(cabe, [], 'todo texto cabe na célula');
    },
  },
  {
    name: 'hora noturna reduzida: o aviso de pausa (art. 71) continua pela hora de relógio',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(() => {
        const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o), c = calc(h); return [hm(c.r), hm(c.d), pauseWarn(h, c).replace(/<[^>]+>/g, '')]; };
        // 6h de relógio, todas noturnas: 06:51 com a redução, e o aviso não muda; com 361 noturnos (412,57 → 06:53) o aviso de 6h aparece pelo relógio (06:01)
        return { seisDeRelogio: t({ ent: '22:00', p1: '01:00', p2: '01:15', sai: '04:15' }), umMinutoAMais: t({ ent: '22:00', p1: '02:00', p2: '02:15', sai: '04:16' }) };
      });
      eq(r, { seisDeRelogio: ['06:00', '06:51', ''], umMinutoAMais: ['06:01', '06:53', 'Jornadas acima de 6h devem ter pausa de pelo menos 1h. Confira.'] }, 'avisos de pausa');
    },
  },
];
