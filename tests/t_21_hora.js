// Campos de hora digitáveis, como uma célula do Excel: 8, 0800, 8:00, 8h30 viram HH:MM ao sair do campo ou com Enter.
const { base, H, assert, eq } = require('./lib');

const wiz = () => { const s = base(); s.max = 1; s.hor[0] = H({ fin: false }); s.act = 0; return s; };
const clk = (p, vp, css) => (vp == 'mobile' ? p.tap(css) : p.click(css));
const ce = (d, k) => `#c1 input.ce[data-d="${d}"][data-k=${k}]`;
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
        '08:30:00': '08:30', '': '', '   ': '',
        '25:00': null, '2500': null, '24:30': null, '8:60': null, '860': null, '8:3': null, '8h3': null, '8:': null, '8.30': null, '8,30': null,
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
      eq(await foco(p), ['Segunda-feira, Entrada', 0, 5], 'clique seleciona o texto todo');
      await p.keyboard.type('730'); await p.keyboard.press('Tab');
      eq(await p.inputValue(ce(0, 'ent')), '07:30', 'campo normalizado');
      eq(await p.evaluate(() => [S.hor[0].ov[0].ent, document.getElementById('cg0_0').textContent]), ['07:30', '08:54'], 'estado e carga do dia');
      eq(await foco(p), ['Segunda-feira, Pausa', 0, 5], 'Tab vai para a próxima célula com o texto selecionado');
      await p.keyboard.type('12'); await p.keyboard.press('Enter');
      eq(await p.evaluate(() => S.hor[0].ov[0].p1), '12:00', 'Enter grava');
      eq(await foco(p), ['Terça-feira, Pausa', 0, 5], 'Enter desce para a mesma coluna do próximo dia');
      await clk(p, vp, ce(4, 'sai'));
      await p.keyboard.type('16h'); await p.keyboard.press('Enter');
      eq(await p.evaluate(() => S.hor[0].ov[4].sai), '16:00', 'sexta gravada');
      eq(await foco(p), ['Sexta-feira, Saída', 0, 5], 'no último dia de trabalho, Enter fica no campo e seleciona');
      eq(await p.evaluate(() => [document.querySelectorAll('.tme').length, JSON.parse(localStorage.getItem('e52b')).hor[0].ov[4].sai]), [0, '16:00'], 'sem mensagem e salvo');
      if (vp == 'desktop') {
        await p.dblclick(ce(2, 'ent'));
        eq(await foco(p), ['Quarta-feira, Entrada', 5, 5], 'clique duplo põe o cursor no fim, para editar parte da hora');
        await p.keyboard.press('Backspace'); await p.keyboard.type('5'); await p.keyboard.press('Tab');
        eq(await p.evaluate(() => S.hor[0].ov[2].ent), '08:05', 'editou só o último dígito');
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
      eq(await p.evaluate(() => S.hor[0].ov[1].sai), '', 'estado vazio (não fica a hora antiga escondida)');
      const msg = 'Terça-feira, Saída: “25:00” não é uma hora válida. Digite de 00:00 a 23:59, por exemplo 8, 0800 ou 8:30. O campo ficou vazio.';
      eq(await p.evaluate(() => [document.querySelector('.tme').textContent, document.querySelector('input.ce[aria-invalid=true]').getAttribute('aria-label'), document.querySelector('input.ce[aria-invalid=true]').getAttribute('aria-describedby')]), [msg, 'Terça-feira, Saída', 'tme'], 'mensagem e campo marcado');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, document.getElementById('wm0').textContent]), [1, 'Complete os horários que você alterou direto na tabela, ou clique em “restaurar”.'], 'Próximo bloqueado');
      await clk(p, vp, ce(1, 'sai'));
      await p.keyboard.type('1724'); await p.keyboard.press('Tab');
      eq(await p.evaluate(() => [JSON.stringify(S.hor[0].ov), document.querySelectorAll('.tme,[aria-invalid]').length]), ['{}', 0], 'corrigido: igual ao padrão, a exceção some e a mensagem também');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 2, 'Próximo avança');
    },
  },
  {
    name: 'passo 1: Entrada e Saída digitáveis; hora inválida seguida de clique em Próximo não avança com a hora antiga',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      const ent = '#c1 input[data-l=h][data-k=ent]', sai = '#c1 input[data-l=h][data-k=sai]';
      eq(await p.evaluate(() => [...document.querySelectorAll('#c1 input[data-l=h][data-tm]')].map(e => [e.dataset.k, e.type, e.inputMode])), [['ent', 'text', 'numeric'], ['sai', 'text', 'numeric'], ['p1', 'text', 'numeric'], ['p2', 'text', 'numeric']], 'campos do passo 1');
      await clk(p, vp, ent);
      eq(await foco(p), ['ent', 0, 5], 'clique seleciona');
      await p.keyboard.type('0700'); await p.keyboard.press('Tab');
      eq(await p.evaluate(() => [S.hor[0].ent, document.querySelector('#c1 input.ce[data-d="2"][data-k=ent]').value]), ['07:00', '07:00'], 'estado e grade');
      eq(await foco(p), ['sai', 0, 5], 'o Tab levou à Saída final com o texto selecionado');
      await clk(p, vp, sai);
      eq(await foco(p), ['sai', 0, 5], 'clicar no campo que já tem o foco mantém tudo selecionado');
      await p.keyboard.type('1773');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].sai, S.hor[0].pg]), ['', 1], 'não avança e não fica a saída antiga');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, document.getElementById('wm0').textContent]), [1, 'Informe a entrada e a saída final.'], 'Próximo de novo: bloqueado');
      eq(await p.evaluate(() => document.querySelector('.tme').textContent), 'Saída final: “1773” não é uma hora válida. Digite de 00:00 a 23:59, por exemplo 8, 0800 ou 8:30. O campo ficou vazio.', 'mensagem');
      await clk(p, vp, sai);
      await p.keyboard.type('16h24'); await p.keyboard.press('Enter');
      eq(await p.evaluate(css => [S.hor[0].sai, document.querySelector(css).value, document.querySelectorAll('.tme').length], sai), ['16:24', '16:24', 0], 'corrigido');
      await clk(p, vp, '[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 2, 'Próximo avança');
    },
  },
  {
    name: 'botão acionado sem o campo perder o foco (como em alguns celulares) grava a hora digitada antes de agir',
    fn: async ({ open, vp }) => {
      const { p } = await open({ state: wiz() });
      eq(await p.evaluate(() => { const c = document.querySelector('#c1 input[data-l=h][data-k=sai]'); c.focus(); c.value = '1773'; document.querySelector('[data-a=wn][data-i="0"]').click(); return [document.activeElement === c, S.hor[0].sai, S.hor[0].pg, document.getElementById('wm0').textContent]; }), [true, '', 1, 'Informe a entrada e a saída final.'], 'inválida: não avança com a hora antiga');
      await p.evaluate(() => { const c = document.querySelector('#c1 input[data-l=h][data-k=sai]'); c.focus(); c.value = '17:24'; document.querySelector('#c1 input[data-l=h][data-k=apelido]').focus(); });
      // quinta-feira: 15h30 digitado e, sem sair do campo, o botão de copiar (desktop: para os dias abaixo; celular: para todos)
      const r = await p.evaluate(m => { const c = document.querySelector('#c1 input.ce[data-d="3"][data-k=sai]'); c.focus(); c.value = '1530'; document.querySelector(`[data-a=${m ? 'cpd' : 'cpb'}][data-i="0"][data-d="3"]`).click(); const h = S.hor[0]; return m ? [h.sai, JSON.stringify(h.ov)] : [h.ov[3].sai, h.ov[4].sai]; }, vp == 'mobile');
      eq(r, vp == 'mobile' ? ['15:30', '{}'] : ['15:30', '15:30'], 'válida: gravada antes da cópia, e a cópia usou 15:30');
    },
  },
];
