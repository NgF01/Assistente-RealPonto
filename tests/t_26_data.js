// Campos de data digitados (resposta 21a): dd/mm/aaaa em qualquer idioma do navegador, com a mesma mecânica dos campos de hora.
// Enquanto se digita no fim do campo, as barras entram sozinhas (16122026 → 16/12/2026); grava quando a data está completa;
// ao sair ou com Enter normaliza (ano de 2 dígitos vira 20aa); data inválida explica ao lado do campo. O estado guarda ISO.
const { base, H, assert, eq } = require('./lib');

const clk = (p, vp, css) => (vp == 'mobile' ? p.tap(css) : p.click(css));
// celular: espera o intervalo do toque duplo (que põe o cursor no fim) e confere que o texto ficou todo selecionado
const toque = (p, vp) => async css => {
  if (vp == 'mobile') await p.waitForTimeout(600);
  await clk(p, vp, css);
  eq(await p.evaluate(() => { const a = document.activeElement; return [a.selectionStart, a.selectionEnd == a.value.length]; }), [0, true], 'o toque ou clique em ' + css + ' seleciona o texto todo');
};
const INI = 'input[data-l=e][data-k=inicio]', VIG = 'input[data-l=h][data-k=vig]';
const MSG = (l, t, fim) => `${l}: “${t}” não é uma data válida. Digite dia, mês e ano, por exemplo 16/12/2026 ou 16122026. ${fim}`;

module.exports = [
  {
    name: 'data digitada: formatos aceitos viram ISO; data que não existe, ano fora de 2000–2099 e texto são recusados',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const casos = {
        '16/12/2026': '2026-12-16', '16122026': '2026-12-16', '16-12-2026': '2026-12-16', '16.12.2026': '2026-12-16', ' 16/12/2026 ': '2026-12-16',
        '1/2/2027': '2027-02-01', '2026-12-16': '2026-12-16', '16/12/26': '2026-12-16', '161226': '2026-12-16', '': '', '   ': '',
        '29/02/2028': '2028-02-29', '29/02/2027': null, '31/04/2027': null, '30/04/2027': '2027-04-30', '31/12/2099': '2099-12-31', '01/01/2000': '2000-01-01',
        '31/12/1999': null, '01/01/2100': null, '00/12/2026': null, '16/13/2026': null, '16/00/2026': null, '16/12/202': null, '1612202': null,
        '16/12': null, 'dez/2026': null, '16 de dezembro': null, '2026-02-30': null, '12/16/2026': null,
      };
      const r = await p.evaluate(c => Object.fromEntries(Object.keys(c).map(k => [k, pdt(k)])), casos);
      eq(r, casos, 'pdt');
      eq(await p.evaluate(() => [pdt('16/12/26', true), pdt('161226', true), pdt('16/12/2026', true), pdt('', true)]), [null, null, '2026-12-16', ''], 'enquanto se digita, ano de 2 dígitos ainda não grava');
      const fmt = {
        '': '', '0': '0', '1': '1', '3': '3', '31': '31/', '4': '04/', '16': '16/', '161': '16/1', '163': '16/03/', '1612': '16/12/', '16122': '16/12/2',
        '16122026': '16/12/2026', '161220261': false, '1/': '01/', '16//': '16/', '16/1/': '16/01/', '16/12//': '16/12/', '16-12-': '16/12/', '16.1': '16/1',
        '16/12/20261': false, '16/12/2026/': false, 'ab': null, '16/d': null, '161/2': null,
      };
      eq(await p.evaluate(c => Object.fromEntries(Object.keys(c).map(k => [k, dtFmt(k)])), fmt), fmt, 'dtFmt');
    },
  },
  {
    name: 'data de início da escala: digitada com a máscara, grava ao completar, ano de 2 dígitos ao sair, inválida explica',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: base() });
      await p.click('#stp a[data-g="0"]');
      const st = () => p.evaluate(() => [S.emp.inicio, S.vig, S.hor[0].vig]);
      const val = () => p.inputValue(INI);
      eq(await p.evaluate(c => { const e = document.querySelector(c); return [e.type, e.inputMode, e.placeholder, e.value]; }, INI), ['text', 'numeric', 'dd/mm/aaaa', '16/12/2026'], 'campo de texto com teclado numérico, mostrando dd/mm/aaaa');
      await toque(p, vp)(INI);
      await p.keyboard.type('2012');
      eq([await val(), await st()], ['20/12/', ['2026-12-16', '2026-12-16', '2026-12-16']], 'as barras entram sozinhas; incompleta não grava');
      await p.keyboard.type('2026');
      eq([await val(), await st()], ['20/12/2026', ['2026-12-20', '2026-12-20', '2026-12-20']], 'completa grava na hora, e o horário acompanha');
      await p.keyboard.type('1');
      eq(await val(), '20/12/2026', 'o 9º dígito é recusado');
      await p.keyboard.press('Tab');
      eq([await val(), await st()], ['20/12/2026', ['2026-12-20', '2026-12-20', '2026-12-20']], 'Tab mantém');
      await toque(p, vp)(INI);
      await p.keyboard.type('311227');
      eq([await val(), (await st())[0]], ['31/12/27', '2026-12-20'], 'ano de 2 dígitos ainda não grava');
      await p.keyboard.press('Enter');
      eq([await val(), await st()], ['31/12/2027', ['2027-12-31', '2027-12-31', '2027-12-31']], 'Enter: vira 2027');
      await toque(p, vp)(INI);
      await p.keyboard.type('31022027');
      eq([await val(), (await st())[0]], ['31/02/2027', '2027-12-31'], '31/02 não grava');
      await p.keyboard.press('Tab');
      const m = MSG('Data de início da nova escala 5x2', '31/02/2027', 'O campo ficou vazio.');
      eq([await val(), await st(), await p.evaluate(c => { const e = document.querySelector(c), t = document.querySelector('.tme'); return [e.getAttribute('aria-invalid'), e.getAttribute('aria-describedby'), t && t.textContent, t && t.previousElementSibling === e.closest('label')]; }, INI)],
        ['', ['', '', ''], ['true', 'tme', m, true]], 'inválida: campo vazio, mensagem logo abaixo do campo');
      await toque(p, vp)(INI);
      await p.keyboard.type('16/12/2026');
      eq([await val(), await st(), await p.locator('.tme').count(), await p.getAttribute(INI, 'aria-invalid')], ['16/12/2026', ['2026-12-16', '2026-12-16', '2026-12-16'], 0, null], 'barras digitadas não duplicam; data válida tira a mensagem');
    },
  },
  {
    name: 'data própria do horário: digitada; vazia ou inválida volta a seguir a data da empresa e mostra essa data',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0;
      const { p } = await open({ state: s });
      const st = () => p.evaluate(() => [S.hor[0].vig, S.hor[0].vigP, document.getElementById('vgn0').textContent.slice(0, 20)]);
      eq(await p.inputValue(VIG), '16/12/2026', 'mostra a data da empresa');
      await toque(p, vp)(VIG);
      await p.keyboard.type('10012027');
      await p.keyboard.press('Tab');
      eq([await p.inputValue(VIG), await st()], ['10/01/2027', ['2027-01-10', true, 'Data própria deste h']], 'data própria');
      await toque(p, vp)(VIG);
      await p.keyboard.type('30022027');
      await p.keyboard.press('Tab');
      eq([await p.inputValue(VIG), await st(), await p.locator('.tme').innerText()], ['16/12/2026', ['2026-12-16', false, 'Segue a data de iníc'], MSG('Data de início', '30/02/2027', 'O horário voltou a seguir a data de início da empresa.')], 'inválida: volta a seguir a empresa');
      await toque(p, vp)(VIG);
      await p.keyboard.type('15/01/2027');
      await p.keyboard.press('Enter');
      eq([await p.inputValue(VIG), await st(), await p.locator('.tme').count()], ['15/01/2027', ['2027-01-15', true, 'Data própria deste h'], 0], 'data própria de novo; mensagem sai');
      await toque(p, vp)(VIG);
      await p.keyboard.press('Backspace');
      await p.keyboard.press('Tab');
      eq([await p.inputValue(VIG), await st(), await p.locator('.tme').count()], ['16/12/2026', ['2026-12-16', false, 'Segue a data de iníc'], 0], 'apagar: volta a seguir a empresa, sem mensagem');
    },
  },
  {
    name: 'data em navegador em inglês: o campo mostra e aceita dd/mm/aaaa (não mm/dd)',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: base(), locale: 'en-US' });
      await p.click('#stp a[data-g="0"]');
      eq(await p.evaluate(() => navigator.language), 'en-US', 'idioma do navegador');
      eq(await p.inputValue(INI), '16/12/2026', 'mostra dd/mm/aaaa');
      await toque(p, vp)(INI);
      await p.keyboard.type('05012027');
      await p.keyboard.press('Tab');
      eq([await p.inputValue(INI), await p.evaluate(() => S.emp.inicio)], ['05/01/2027', '2027-01-05'], '05/01/2027 é 5 de janeiro');
    },
  },
];
