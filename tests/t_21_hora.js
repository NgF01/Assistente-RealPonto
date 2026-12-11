// Campos de hora digitáveis, como uma célula do Excel: 8, 0800, 8:00, 8h30 viram HH:MM ao sair do campo ou com Enter.
// Enquanto se digita no fim do campo, a máscara já mostra a hora: 8 → 08:, 0830 → 08:30; o 5º dígito é recusado.
const { base, H, assert, eq } = require('./lib');

const wiz = () => { const s = base(); s.max = 1; s.hor[0] = H({ fin: false }); s.act = 0; return s; };
const clk = (p, vp, css) => (vp == 'mobile' ? p.tap(css) : p.click(css));
const ce = (d, k) => `#c1 input.ce[data-d="${d}"][data-k=${k}]`;
// celular: dois toques rápidos no mesmo ponto da tela viram toque duplo (que põe o cursor no fim, de propósito).
// O Playwright rola cada campo para o mesmo ponto e toca em seguida; espera o intervalo do toque duplo e confere a seleção.
const toque = (p, vp) => async css => {
  if (vp == 'mobile') await p.waitForTimeout(600);
  await clk(p, vp, css);
  eq(await p.evaluate(() => { const a = document.activeElement; return [a.selectionStart, a.selectionEnd == a.value.length]; }), [0, true], 'o toque ou clique em ' + css + ' seleciona o texto todo');
};
const foco = p => p.evaluate(() => { const a = document.activeElement; return [a.getAttribute('aria-label') || a.dataset.k || a.tagName, a.selectionStart, a.selectionEnd]; });

module.exports = [
  {
    name: 'hora digitada: formatos aceitos viram HH:MM; ambíguos e fora da faixa são recusados',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz() });
      const casos = {
        '8': '08:00', '08': '08:00', '800': '08:00', '0800': '08:00', '8:00': '08:00', '08:00': '08:00', ' 8 : 30 ': '08:30',
        '8h': '08:00', '8H': '08:00', '8hs': '08:00', '8hrs': '08:00', '8h30': '08:30', '8h30min': '08:30', '8:30h': '08:30',
        '1724': '17:24', '17:24': '17:24', '123': '01:23', '0': '00:00', '000': '00:00', '23:59': '23:59', '24:00': '00:00', '24': '00:00', '2400': '00:00',
        '08:30:00': '08:30', '': '', '   ': '', '8:': '08:00', '08:': '08:00', '17:': '17:00', '0:': '00:00', '24:': '00:00',
        '25:00': null, '2500': null, '24:30': null, '8:60': null, '860': null, '8:3': null, '8h3': null, '25:': null, ':': null, '12:3': null, '8.30': null, '8,30': null,
        '8pm': null, '8:00 AM': null, 'abc': null, '12345': null, '-1': null, '08:30:15': null, '99': null, '١٢': null,
      };
      const r = await p.evaluate(c => Object.fromEntries(Object.keys(c).map(k => [k, ptm(k)])), casos);
      eq(r, casos, 'ptm');
    },
  },
  {
    name: 'grade: clicar seleciona a hora; digitar e Tab grava; Enter grava e desce para o próximo dia',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      eq(await p.evaluate(() => document.querySelectorAll('input[type=time]').length), 0, 'sem input type=time');
      await clk(p, vp, ce(0, 'ent'));
      eq(await foco(p), ['Segunda-feira, Entrada 1', 0, 5], 'clique seleciona o texto todo');
      await p.keyboard.type('730'); await p.keyboard.press('Tab');
      eq(await p.inputValue(ce(0, 'ent')), '07:30', 'campo normalizado');
      eq(await p.evaluate(() => [S.hor[0].dv[0].ent, document.getElementById('cg0_0').textContent, S.hor[0].dv[1].ent]), ['07:30', '08:54', '08:00'], 'estado e carga do dia; cada dia é digitado (terça não muda)');
      eq(await foco(p), ['Segunda-feira, Saída 1', 0, 5], 'Tab vai para a próxima célula com o texto selecionado');
      await p.keyboard.type('12'); await p.keyboard.press('Enter');
      eq(await p.evaluate(() => S.hor[0].dv[0].p1), '12:00', 'Enter grava');
      eq(await foco(p), ['Terça-feira, Saída 1', 0, 5], 'Enter desce para a mesma coluna do próximo dia');
      await clk(p, vp, ce(4, 'sai'));
      await p.keyboard.type('16h'); await p.keyboard.press('Enter');
      eq(await p.evaluate(() => S.hor[0].dv[4].sai), '16:00', 'sexta gravada');
      eq(await foco(p), ['Sexta-feira, Saída 2', 0, 5], 'no último dia de trabalho, Enter fica no campo e seleciona');
      eq(await p.evaluate(() => [document.querySelectorAll('.tme').length, JSON.parse(localStorage.getItem('e52b')).hor[0].dv[4].sai]), [0, '16:00'], 'sem mensagem e salvo');
      if (vp == 'desktop') {
        await p.dblclick(ce(2, 'ent'));
        eq(await foco(p), ['Quarta-feira, Entrada 1', 5, 5], 'clique duplo põe o cursor no fim, para editar parte da hora');
        await p.keyboard.press('Backspace'); await p.keyboard.type('5'); await p.keyboard.press('Tab');
        eq(await p.evaluate(() => S.hor[0].dv[2].ent), '08:05', 'editou só o último dígito');
      }
    },
  },
  {
    name: 'grade: hora inválida esvazia o campo, explica ao lado e bloqueia o Próximo até ser corrigida',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      await clk(p, vp, ce(1, 'sai'));
      await p.evaluate(css => { document.querySelector(css)._velho = 1; }, ce(1, 'sai'));
      await p.keyboard.type('25:00'); await p.keyboard.press('Tab'); await p.waitForTimeout(30);
      eq(await p.evaluate(css => !document.querySelector(css)._velho, ce(1, 'sai')), true, 'o Tab saiu da grade e a prévia foi redesenhada');
      eq(await p.inputValue(ce(1, 'sai')), '', 'campo vazio');
      eq(await p.evaluate(() => S.hor[0].dv[1].sai), '', 'estado vazio (não fica a hora antiga escondida)');
      const msg = 'Terça-feira, Saída 2: “25:00” não é uma hora válida. Digite de 00:00 a 23:59, por exemplo 8, 0800 ou 8:30. O campo ficou vazio.';
      eq(await p.evaluate(() => [document.querySelector('.tme').textContent, document.querySelector('input.ce[aria-invalid=true]').getAttribute('aria-label'), document.querySelector('input.ce[aria-invalid=true]').getAttribute('aria-describedby')]), [msg, 'Terça-feira, Saída 2', 'tme'], 'mensagem e campo marcado');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, document.getElementById('wm0').textContent]), [1, 'Preencha as 4 colunas de Terça-feira. Se o horário não tem pausa, deixe Entrada 2 e Saída 2 em branco em todos os dias.'], 'Próximo bloqueado');
      await clk(p, vp, ce(1, 'sai'));
      await p.keyboard.type('1724'); await p.keyboard.press('Tab');
      eq(await p.evaluate(() => [JSON.stringify(S.hor[0].ov), document.querySelectorAll('.tme,[aria-invalid]').length]), ['{}', 0], 'corrigido: igual à segunda, terça não fica como dia diferente, e a mensagem some');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 2, 'Próximo avança');
    },
  },
  {
    name: 'grade: células digitáveis (texto, teclado numérico); hora inválida seguida de clique em Próximo não avança com a hora antiga',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      const ent = ce(0, 'ent'), sai = ce(0, 'sai');
      eq(await p.evaluate(() => { const c = [...document.querySelectorAll('#c1 input.ce')]; return [c.length, [...new Set(c.map(e => e.type + '/' + e.inputMode))]]; }), [20, ['text/numeric']], 'as 20 células dos 5 dias de trabalho');
      await clk(p, vp, ent);
      eq(await foco(p), ['Segunda-feira, Entrada 1', 0, 5], 'clique seleciona');
      await p.keyboard.type('0700'); await p.keyboard.press('Tab');
      eq(await p.evaluate(() => [S.hor[0].dv[0].ent, S.hor[0].ent, document.querySelector('#c1 input.ce[data-d="2"][data-k=ent]').value]), ['07:00', '07:00', '08:00'], 'estado; a quarta não muda (cada dia é digitado)');
      eq(await foco(p), ['Segunda-feira, Saída 1', 0, 5], 'o Tab levou à Saída 1 com o texto selecionado');
      await clk(p, vp, sai);
      eq(await foco(p), ['Segunda-feira, Saída 2', 0, 5], 'clique na Saída 2 seleciona');
      if (vp == 'mobile') await p.waitForTimeout(600); // dois toques rápidos viram toque duplo (cursor no fim, de propósito)
      await clk(p, vp, sai);
      eq(await foco(p), ['Segunda-feira, Saída 2', 0, 5], 'clicar no campo que já tem o foco mantém tudo selecionado');
      await p.keyboard.type('1773');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].dv[0].sai, S.hor[0].pg]), ['', 1], 'não avança e não fica a saída antiga');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, document.getElementById('wm0').textContent]), [1, 'Preencha as 4 colunas de Segunda-feira. Se o horário não tem pausa, deixe Entrada 2 e Saída 2 em branco em todos os dias.'], 'Próximo de novo: bloqueado');
      eq(await p.evaluate(() => document.querySelector('.tme').textContent), 'Segunda-feira, Saída 2: “17:73” não é uma hora válida. Digite de 00:00 a 23:59, por exemplo 8, 0800 ou 8:30. O campo ficou vazio.', 'mensagem');
      await clk(p, vp, sai);
      await p.keyboard.type('16h24'); await p.keyboard.press('Enter');
      eq(await p.evaluate(css => [S.hor[0].dv[0].sai, document.querySelector(css).value, document.querySelectorAll('.tme').length], sai), ['16:24', '16:24', 0], 'corrigido');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 2, 'Próximo avança');
    },
  },
  {
    name: 'botão acionado sem o campo perder o foco (como em alguns celulares) grava a hora digitada antes de agir',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      eq(await p.evaluate(() => { const c = document.querySelector('#c1 input.ce[data-d="0"][data-k=sai]'); c.focus(); c.value = '1773'; document.querySelector('[data-a=wn][data-i="0"]').click(); return [document.activeElement === c, S.hor[0].dv[0].sai, S.hor[0].pg, document.getElementById('wm0').textContent]; }), [true, '', 1, 'Preencha as 4 colunas de Segunda-feira. Se o horário não tem pausa, deixe Entrada 2 e Saída 2 em branco em todos os dias.'], 'inválida: não avança com a hora antiga');
      await p.evaluate(() => { const c = document.querySelector('#c1 input.ce[data-d="0"][data-k=sai]'); c.focus(); c.value = '17:24'; document.querySelector('#c1 input.ce[data-d="0"][data-k=ent]').focus(); }); // o foco sai para outra célula da grade
      // quinta-feira: 15h30 digitado e, sem sair do campo, o botão de copiar (desktop: para os dias abaixo; celular: para todos)
      const r = await p.evaluate(m => { const c = document.querySelector('#c1 input.ce[data-d="3"][data-k=sai]'); c.focus(); c.value = '1530'; document.querySelector(`[data-a=${m ? 'cpd' : 'cpb'}][data-i="0"][data-d="3"]`).click(); const h = S.hor[0]; return m ? [h.sai, JSON.stringify(h.ov)] : [h.ov[3].sai, h.ov[4].sai]; }, vp == 'mobile');
      eq(r, vp == 'mobile' ? ['15:30', '{}'] : ['15:30', '15:30'], 'válida: gravada antes da cópia, e a cópia usou 15:30');
    },
  },
  {
    name: 'máscara: tabela do texto mostrado enquanto se digita (false recusa a tecla; null deixa como foi digitado)',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz() });
      const casos = {
        '': '', '0': '0', '1': '1', '2': '2', '3': '03:', '8': '08:', '00': '00:', '08': '08:', '17': '17:', '24': '24:', '25': '25:',
        '000': '00:0', '083': '08:3', '123': '12:3', '0000': '00:00', '0830': '08:30', '1730': '17:30', '830': '08:30', ' 8 ': '08:',
        '00000': false, '17300': false, '8300': false,
        '8:': '08:', '1:': '01:', '0:': '00:', '08::': '08:', '08:h': '08:', '8h': '08:', '8hs': '08:', '8hrs': '08:', '8h3': '08:3', '8h30': '08:30', '08:30': '08:30',
        '08:30h': false, '08:300': false, '08:30:': false, '08:30:0': false, '08:30m': false,
        '08:p': null, '08:pm': null, '08:30p': null, '08:30am': null, '08:.': null, '8.': null, '08:3:': null, ':': null, 'h': null, 'x': null, '٨': null,
      };
      const r = await p.evaluate(c => Object.fromEntries(Object.keys(c).map(k => [k, tmFmt(k)])), casos);
      eq(r, casos, 'tmFmt');
      const v = await p.evaluate(c => Object.keys(c).filter(k => typeof c[k] == 'string').map(k => [c[k], ptm(c[k])]), casos);
      eq(v.filter(([t, q]) => q != null && q !== '' && !/^\d\d:\d\d$/.test(q)), [], 'todo texto mostrado é hora válida, vazio ou recusado ao sair');
    },
  },
  {
    name: 'máscara: a hora já aparece como HH:MM enquanto se digita; o 5º dígito é recusado; apagar não trava nos dois-pontos',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      const v = css => p.inputValue(css), st = f => p.evaluate(f), clk = toque(p, vp);
      // o caso da captura de tela: 000000 na Entrada de segunda; o campo mostra 00:00 e a carga do dia é a de 00:00
      await clk(ce(0, 'ent'));
      await p.keyboard.type('0');
      eq(await v(ce(0, 'ent')), '0', '0 fica 0 (pode ser 00 a 09)');
      await p.keyboard.type('0');
      eq(await v(ce(0, 'ent')), '00:', 'no 2º dígito entram os dois-pontos');
      await p.keyboard.type('0000');
      eq([await v(ce(0, 'ent')), await st(() => [S.hor[0].dv[0].ent, document.getElementById('cg0_0').textContent])], ['00:00', ['00:00', '17:07']], '000000: o campo para em 00:00, igual ao gravado e à carga (00:00–05:00 com hora noturna reduzida)');
      eq(await foco(p), ['Segunda-feira, Entrada 1', 5, 5], 'cursor no fim');
      // apagar: cada Backspace tira um caractere; em "00" os dois-pontos não voltam sozinhos
      await p.keyboard.press('Backspace');
      eq(await v(ce(0, 'ent')), '00:0', 'Backspace 1');
      await p.keyboard.press('Backspace');
      eq(await v(ce(0, 'ent')), '00:', 'Backspace 2');
      await p.keyboard.press('Backspace');
      eq(await v(ce(0, 'ent')), '00', 'Backspace 3: não trava nos dois-pontos');
      await p.keyboard.press('Backspace');
      await p.keyboard.type('7');
      eq(await v(ce(0, 'ent')), '07:', 'depois de apagar, 7 vira 07:');
      await p.keyboard.type('45'); await p.keyboard.press('Tab');
      eq([await v(ce(0, 'ent')), await st(() => [S.hor[0].dv[0].ent, document.getElementById('cg0_0').textContent])], ['07:45', ['07:45', '08:39']], '07:45 gravado');
      // terça, Entrada 1: 7 já vira 07: e grava 07:00 (a carga acompanha)
      const ent = ce(1, 'ent'), sai = ce(1, 'sai');
      await clk(ent);
      await p.keyboard.type('7');
      eq([await v(ent), await st(() => S.hor[0].dv[1].ent)], ['07:', '07:00'], '7: campo 07:, gravado 07:00');
      await p.keyboard.type('3');
      eq([await v(ent), await st(() => S.hor[0].dv[1].ent)], ['07:3', '07:00'], '07:3 ainda não é hora: fica gravado 07:00');
      await p.keyboard.type('0');
      eq([await v(ent), await st(() => S.hor[0].dv[1].ent), await foco(p)], ['07:30', '07:30', ['Terça-feira, Entrada 1', 5, 5]], '07:30');
      // Saída 2: 1 espera o 2º dígito; 17 vira 17:; o 5º dígito é recusado
      await clk(sai);
      await p.keyboard.type('1');
      eq(await v(sai), '1', '1 fica 1 (pode ser 10 a 19)');
      await p.keyboard.type('7');
      eq(await v(sai), '17:', '17:');
      await p.keyboard.type('305');
      eq([await v(sai), await st(() => S.hor[0].dv[1].sai)], ['17:30', '17:30'], 'o 5º dígito não entra');
      // 2 dígitos e Tab: 18: vira 18:00
      await clk(sai);
      await p.keyboard.type('18'); await p.keyboard.press('Tab');
      eq([await v(sai), await st(() => S.hor[0].dv[1].sai)], ['18:00', '18:00'], '18 e Tab: 18:00');
      eq(await st(() => document.querySelectorAll('.tme,[aria-invalid]').length), 0, 'sem mensagem de erro');
    },
  },
  {
    name: 'máscara: h, hs e dois-pontos digitados; colar; pm e 12:3 ficam como foram digitados e são recusados ao sair',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      const v = css => p.inputValue(css), st = f => p.evaluate(f), clk = toque(p, vp);
      const msg = (l, t) => `${l}: “${t}” não é uma hora válida. Digite de 00:00 a 23:59, por exemplo 8, 0800 ou 8:30. O campo ficou vazio.`;
      await clk(ce(1, 'sai'));
      await p.keyboard.type('17h');
      eq(await v(ce(1, 'sai')), '17:', '17h: o h vira os dois-pontos');
      await p.keyboard.type('30');
      eq(await v(ce(1, 'sai')), '17:30', '17h30');
      await clk(ce(2, 'sai'));
      await p.keyboard.type('18hs');
      eq(await v(ce(2, 'sai')), '18:', '18hs');
      await p.keyboard.press('Tab');
      eq(await st(() => [S.hor[0].dv[1].sai, S.hor[0].dv[2].sai]), ['17:30', '18:00'], 'gravados');
      await clk(ce(3, 'ent'));
      await p.keyboard.type('7:');
      eq(await v(ce(3, 'ent')), '07:', '7 e dois-pontos: não repete os dois-pontos');
      await p.keyboard.type('15');
      eq(await v(ce(3, 'ent')), '07:15', '07:15');
      await clk(ce(4, 'ent'));
      await p.keyboard.type('1:');
      eq(await v(ce(4, 'ent')), '01:', '1 e dois-pontos: 01:');
      // colar: hora válida vira HH:MM na hora; fora do padrão fica como veio
      const colar = (css, t) => p.evaluate(([css, t]) => { const c = document.querySelector(css); c.focus(); c.select(); c.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertFromPaste', data: t })); c.value = t; c.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: t })); return c.value; }, [css, t]);
      eq(await colar(ce(4, 'ent'), '0715'), '07:15', 'colar 0715');
      eq(await st(() => S.hor[0].dv[4].ent), '07:15', 'colado e gravado');
      eq(await colar(ce(4, 'p1'), '8.30'), '8.30', 'colar 8.30: fica como veio');
      // pm: a máscara não esconde as letras; ao sair, o campo esvazia e explica
      await clk(ce(0, 'sai'));
      await p.keyboard.type('8pm');
      eq(await v(ce(0, 'sai')), '08:pm', '8pm aparece como foi digitado');
      await p.keyboard.press('Tab');
      eq([await v(ce(0, 'sai')), await st(() => [S.hor[0].dv[0].sai, document.querySelector('.tme').textContent])], ['', ['', msg('Segunda-feira, Saída 2', '08:pm')]], '8pm recusado');
      // 123 agora mostra 12:3 (antes virava 01:23 sem aparecer): incompleto, é recusado ao sair
      await clk(ce(0, 'sai'));
      await p.keyboard.type('123');
      eq(await v(ce(0, 'sai')), '12:3', '123 mostra 12:3');
      await p.keyboard.press('Enter');
      eq([await v(ce(0, 'sai')), await st(() => document.querySelector('.tme').textContent)], ['', msg('Segunda-feira, Saída 2', '12:3')], '12:3 recusado');
    },
  },
];
