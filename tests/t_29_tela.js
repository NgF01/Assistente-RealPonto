// Horários sem descer a tela (pedido do cliente): no computador, o passo 1 do horário (Grade) mostra os campos à esquerda
// e a semana à direita, tudo numa tela, com o "Próximo passo" sempre visível. Em janela estreita e no celular, os campos vêm antes da semana.
// O passo 2 (Configuração) também fica em duas colunas no computador; em janela estreita e no celular, continua numa coluna.
const { base, H, assert, eq } = require('./lib');

// espera a rolagem suave terminar
const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };

module.exports = [
  {
    name: 'passo 1 no computador (1366x900): campos à esquerda e semana à direita, tudo na tela, sem rolar ao digitar',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      // "← Voltar" do passo 2 leva ao passo 1 e ancora o cartão abaixo do cabeçalho fixo
      await p.click('[data-a=wb][data-i="0"]'); await quieto(p);
      const r = await p.evaluate(() => {
        const R = q => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
        // área útil: do cabeçalho fixo até o rodapé dos botões (ou até o fim da tela, se o rodapé estiver abaixo dela)
        const topo = document.querySelector('.stw').getBoundingClientRect().bottom, rod = Math.min(innerHeight, document.querySelector('#wc0 .wb').getBoundingClientRect().top);
        const itens = { atalho: '#wc0 .atalho .cs-b', nome: '#wc0 input[data-k=apelido]', entrada: '#wc0 input[data-l=h][data-k=ent]', saida: '#wc0 input[data-l=h][data-k=sai]',
          pausa: '#wc0 input[data-l=h][data-k=p1]', volta: '#wc0 input[data-l=h][data-k=p2]', semPausa: '#wc0 input[data-k=semPausa]', fixas: '#wc0 input[name=folga0][value=fixas]',
          rotativas: '#wc0 input[name=folga0][value=rotativas]', titulo: '#wc0 .ch b', resumo: '#sm0', limite: '#pw0 .okk' };
        const fora = Object.entries(itens).filter(([, q]) => { const b = R(q); return !b || b.t < topo - 1 || b.b > rod + 1; }).map(([k]) => k);
        const linhas = [...document.querySelectorAll('#wc0 table.gr tr')];
        linhas.forEach((tr, j) => { const b = tr.getBoundingClientRect(); if (b.top < topo - 1 || b.bottom > rod + 1) fora.push('linha ' + j); });
        const alt = linhas.slice(1, 8).map(tr => Math.round(tr.getBoundingClientRect().height));
        const ent = R('#wc0 input[data-l=h][data-k=ent]'), tab = R('#wc0 table.gr'), bt = R('#wc0 [data-a=wn]');
        return { fora, alt, lado: ent.r < tab.l && ent.t < tab.b && ent.b > tab.t, botao: bt.t >= 0 && bt.b <= innerHeight, y: scrollY };
      });
      eq(r.fora, [], 'tudo entre o cabeçalho fixo e o rodapé dos botões');
      eq(r.lado, true, 'campos à esquerda da tabela, na mesma altura');
      eq(r.botao, true, '"Próximo passo" na tela');
      // as 7 linhas da semana com a mesma altura (o "+" da folga não aumenta a linha)
      assert(Math.max(...r.alt) - Math.min(...r.alt) <= 2, 'alturas das linhas: ' + r.alt.join(', '));
      // digitar a entrada atualiza a semana ao lado, sem a tela mudar de lugar
      await p.click('#wc0 input[data-l=h][data-k=ent]'); await p.keyboard.press('Control+A'); await p.keyboard.type('0730'); await p.keyboard.press('Tab');
      await p.waitForTimeout(150);
      eq(await p.inputValue('#wc0 input.ce[data-d="0"][data-k=ent]'), '07:30', 'segunda-feira com a nova entrada');
      eq(await p.evaluate(() => scrollY), r.y, 'a tela não rolou');
    },
  },
  {
    name: 'passo 1 em janela estreita (1100 px) e no celular: modelo, nome, horário e folgas antes da semana, sem rolagem lateral',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const y = await p.evaluate(() => ['#wc0 .atalho', '#wc0 input[data-k=apelido]', '#wc0 input[data-l=h][data-k=ent]', '#wc0 .gc .rad', '#pv0'].map(q => document.querySelector(q).getBoundingClientRect().top + scrollY));
      assert(y.every((v, i) => !i || v > y[i - 1]), 'ordem de cima para baixo: ' + y.map(Math.round).join(' < '));
      eq(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
    },
  },
  {
    name: 'passo 2 no computador (1366x900): almoço e virada do dia à esquerda, tolerâncias e hora extra à direita, tudo na tela com os botões',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('[data-a=wn][data-i="0"]'); await quieto(p);
      const r = await p.evaluate(() => {
        const topo = document.querySelector('.stw').getBoundingClientRect().bottom, rod = Math.min(innerHeight, document.querySelector('#wc0 .wb').getBoundingClientRect().top);
        const dsr = [...document.querySelectorAll('#wc0 .sum')].find(e => e.textContent.includes('DSR'));
        const itens = { titulo: [...document.querySelectorAll('#wc0 .nr > .q')], almoco: [...document.querySelectorAll('#wc0 .rad label:has(input[name=almoco0])')], virada: [...document.querySelectorAll('#wc0 .rad label:has(input[name=fech0])')],
          art58: [...document.querySelectorAll('#wc0 input[data-k=art58]')], tolerancias: [...document.querySelectorAll('#wc0 input[data-k=tolE],#wc0 input[data-k=tolF],#wc0 input[data-k=limE],#wc0 input[data-k=limF]')],
          dicaArt58: [...document.querySelectorAll('#wc0 input[data-k=limF]')].map(e => e.closest('.g2').nextElementSibling), horaExtra: [...document.querySelectorAll('#wc0 .rad label:has(input[name=hx0])')], dsr: [dsr] };
        const fora = Object.entries(itens).filter(([, es]) => !es.length || es.some(e => { const b = e && e.getBoundingClientRect(); return !b || b.top < topo - 1 || b.bottom > rod + 1; })).map(([k]) => k);
        const al = document.querySelector('#wc0 .rad label:has(input[name=almoco0])').getBoundingClientRect(), tl = document.querySelector('#wc0 label.ck:has(input[data-k=art58])').getBoundingClientRect();
        const bt = ['wb', 'wn'].map(a => { const b = document.querySelector(`#wc0 [data-a=${a}]`).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
        return { fora, lado: al.right < tl.left && al.top < tl.bottom && al.bottom > tl.top, bt };
      });
      eq(r.fora, [], 'perguntas do passo 2 entre o cabeçalho fixo e o rodapé dos botões');
      eq(r.lado, true, 'almoço à esquerda da tolerância do art. 58, na mesma altura');
      eq(r.bt, [true, true], '"Voltar" e "Próximo passo" na tela');
    },
  },
  {
    name: 'passo 2 em janela estreita (1100 px) e no celular: almoço, virada do dia, tolerâncias, hora extra e DSR, nessa ordem, sem rolagem lateral',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const y = await p.evaluate(() => [document.querySelector('#wc0 input[name=almoco0]'), document.querySelector('#wc0 input[name=fech0]'), document.querySelector('#wc0 input[data-k=art58]'), document.querySelector('#wc0 input[name=hx0]'),
        [...document.querySelectorAll('#wc0 .sum')].find(e => e.textContent.includes('DSR'))].map(e => e.getBoundingClientRect().top + scrollY));
      assert(y.every((v, i) => !i || v > y[i - 1]), 'ordem de cima para baixo: ' + y.map(Math.round).join(' < '));
      eq(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
    },
  },
  {
    name: 'ao avançar para o passo 2, o título do horário fica logo abaixo do cabeçalho fixo (não fica escondido atrás dele)',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('[data-a=wn][data-i="0"]'); await quieto(p);
      const r = await p.evaluate(() => { const t = document.querySelector('.stw').getBoundingClientRect().bottom, b = document.querySelector('#wc0 .ch b').getBoundingClientRect(); return { passo: document.querySelector('#wc0 .wz .cu').textContent, dist: Math.round(b.top - t) }; });
      assert(r.passo.includes('Configuração'), 'passo 2: ' + r.passo);
      assert(r.dist >= 0 && r.dist <= 40, 'título a ' + r.dist + ' px do cabeçalho fixo');
    },
  },
];
