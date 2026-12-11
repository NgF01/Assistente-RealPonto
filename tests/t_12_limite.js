// Aviso de limite semanal (pela vigência) e confirmação "tudo certo"; aviso de dias ≠ 5 no Conferir.
const { base, H, fillB, download, readXlsx, assert, eq } = require('./lib');
const row = (sh, k) => sh.find(r => r[0] === k);

module.exports = [
  {
    name: 'limite: 42h dentro mostra "tudo certo"; 43h mostra aviso; xlsx traz a situação',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false }); s.act = 0;
      const { p } = await open({ state: s });
      eq(await p.locator('#pv0 .okk').innerText(), 'Tudo certo com o cadastro deste horário: 42:00 por semana, dentro do limite de 42h para a vigência a partir de 16/12/2026.', 'ok');
      await fillB(p, '#c1 input.ce[data-d="0"][data-k=sai]', '17:36'); // segunda até 17:36, copiada para os outros dias
      await p.click(vp == 'mobile' ? '[data-a=cpd][data-i="0"][data-d="0"]' : '[data-a=cpb][data-i="0"][data-d="0"]');
      eq(await p.locator('#pv0 .sum.wn').innerText(), 'Atenção: este horário soma 43:00 por semana, acima do limite de 42h para a vigência a partir de 16/12/2026. Confirme com o seu contador ou jurídico antes de seguir.', 'aviso');
      eq(await p.locator('#pv0 .okk').count(), 0, 'sem ok');
      const s2 = base(); s2.hor[0] = H({ sai: '17:36' });
      const o = await open({ state: s2 });
      assert((await o.p.locator('#c2 .hc .sum.wn').innerText()).includes('acima do limite de 42h'), 'aviso no Conferir');
      const x = await download(o.p, () => o.p.click('[data-a=gen]'));
      const hq = readXlsx(x.file).data['Horários criados'];
      eq([row(hq, 'Limite semanal')[1], row(hq, 'Limite semanal')[5]], ['42h (vigência a partir de 16/12/2026)', 'ACIMA DO LIMITE: 43:00'], 'xlsx');
    },
  },
  {
    name: 'limite: 44h até 15/12/2026 e 40h a partir de 16/12/2027',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      eq(await p.evaluate(() => ['2026-12-15', '2026-12-16', '2027-12-15', '2027-12-16'].map(d => { const h = Object.assign({}, S.hor[0], { vig: d }); const L = limInfo(h); return [L.lm / 60, L.ok]; })), [[44, true], [42, true], [42, true], [40, false]], 'limites');
    },
  },
  {
    name: 'M2: dias de trabalho diferente de 5 só avisa (inclusive no Conferir)',
    fn: async ({ open }) => {
      const s = base(); s.hor[0] = H({ dias: ['T', 'T', 'T', 'T', 'F', 'F', 'F'] });
      const { p } = await open({ state: s });
      assert((await p.locator('#c2 .hc').innerText()).includes('A escala 5x2 prevê 5 dias de trabalho; este horário tem 4.'), 'aviso');
      assert(await download(p, () => p.click('[data-a=gen]')), 'gera normalmente (só aviso)');
    },
  },
  {
    name: 'limite e avisos da prévia acompanham a edição na grade, também ao passar de célula em célula',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false }); s.act = 0;
      const { p } = await open({ state: s });
      const ce = (d, k) => `#c1 input.ce[data-d="${d}"][data-k=${k}]`;
      const caixa = () => p.evaluate(() => [...document.querySelectorAll('#pv0 .sum.okk, #pv0 .sum.wn, #pv0 .msg')].map(e => e.textContent));
      const foco = () => p.evaluate(() => [document.activeElement.getAttribute('aria-label'), document.activeElement.value]);
      const ok = 'Tudo certo com o cadastro deste horário: 42:00 por semana, dentro do limite de 42h para a vigência a partir de 16/12/2026.';
      // segunda 00:00–12:00 / 13:00–17:24: 984 de relógio, 300 entre 0h e 5h (hora noturna reduzida): 1026,86 → 17:07; semana 4 × 08:24 + 17:07 = 50:43
      const acima = 'Atenção: este horário soma 50:43 por semana (com hora noturna reduzida), acima do limite de 42h para a vigência a partir de 16/12/2026. Confirme com o seu contador ou jurídico antes de seguir.';
      eq(await caixa(), [ok], 'início');
      await (vp == 'mobile' ? p.tap(ce(0, 'ent')) : p.click(ce(0, 'ent')));
      await p.keyboard.type('0000');
      eq([await caixa(), await p.locator('#tt0').innerText()], [[acima], '50:43'], 'digitando 00:00 na Entrada de segunda: o aviso acompanha o total');
      eq(await foco(), ['Segunda-feira, Entrada 1', '00:00'], 'o foco e o texto continuam no campo');
      await p.keyboard.press('Tab');
      eq([await foco(), await caixa()], [['Segunda-feira, Saída 1', '12:00'], [acima]], 'Tab para a célula ao lado: ainda na grade, o aviso continua certo');
      await p.keyboard.press('Shift+Tab');
      await p.keyboard.type('08');
      eq([await foco(), await caixa()], [['Segunda-feira, Entrada 1', '08:'], [ok]], 'de volta a 08:00: tudo certo de novo, sem sair do campo');
      await p.keyboard.press('Tab');
      await p.keyboard.type('7');
      eq(await caixa(), ['Segunda-feira: A pausa precisa ficar entre a entrada e a saída, e a volta da pausa precisa ser depois da saída para a pausa.'], 'pausa 07:00 antes da entrada: a mensagem da ordem aparece');
    },
  },
];
