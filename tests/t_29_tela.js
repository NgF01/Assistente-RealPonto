// Horários sem descer a tela (pedido do cliente): no computador, o passo 1 do horário (Grade) mostra os campos à esquerda
// e a semana à direita, tudo numa tela, com o "Próximo passo" sempre visível. Em janela estreita e no celular, os campos vêm antes da semana.
// O passo 2 é uma lista de configurações, cada uma com o valor atual e "Mudar" (uma aberta por vez); cabe numa tela no computador.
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
        const itens = { atalho: '#wc0 .atalho .cs-b', entrada: '#wc0 input[data-l=h][data-k=ent]', saida: '#wc0 input[data-l=h][data-k=sai]',
          pausa: '#wc0 input[data-l=h][data-k=p1]', volta: '#wc0 input[data-l=h][data-k=p2]', titulo: '#wc0 .ch b', resumo: '#sm0', limite: '#pw0 .okk' };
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
    name: 'passo 1 em janela estreita (1100 px) e no celular: modelo, horário de trabalho e pausa antes da semana, sem rolagem lateral',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const y = await p.evaluate(() => ['#wc0 .atalho', '#wc0 input[data-l=h][data-k=ent]', '#wc0 input[data-l=h][data-k=p1]', '#pv0'].map(q => document.querySelector(q).getBoundingClientRect().top + scrollY));
      assert(y.every((v, i) => !i || v > y[i - 1]), 'ordem de cima para baixo: ' + y.map(Math.round).join(' < '));
      eq(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
    },
  },
  {
    name: 'passo 2 no computador (1366x900): lista de configurações com o padrão e "Mudar", tudo na tela com os botões; uma configuração aberta por vez',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1, almoco: '' }); s.act = 0;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('[data-a=wn][data-i="0"]'); await quieto(p);
      const lista = () => p.evaluate(() => {
        const topo = document.querySelector('.stw').getBoundingClientRect().bottom, rod = Math.min(innerHeight, document.querySelector('#wc0 .wb').getBoundingClientRect().top);
        const rows = [...document.querySelectorAll('#wc0 .cfr')];
        return { titulo: document.querySelector('#wc0 .nr > .q').textContent,
          linhas: rows.map(r => [r.dataset.cr, r.querySelector('.cfl').textContent, (r.querySelector('.cfv') || {}).textContent || null, (r.querySelector('[data-a=cfm]') || {}).textContent || null]),
          fora: rows.filter(r => { const b = r.getBoundingClientRect(); return b.top < topo - 1 || b.bottom > rod + 1; }).map(r => r.dataset.cr),
          almoco: [...document.querySelectorAll('#wc0 [data-cr=almoco] input[name=almoco0]')].map(e => e.closest('label').textContent.trim()),
          abertas: rows.filter(r => r.querySelector('.cfe')).map(r => r.dataset.cr),
          bt: ['wb', 'wn'].map(a => { const b = document.querySelector(`#wc0 [data-a=${a}]`).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }) };
      });
      const r = await lista();
      eq(r.titulo, 'Deseja acrescentar ou mudar as configurações do horário?', 'título do passo 2');
      eq(r.linhas, [['nome', 'Nome do horário', 'Administrativo', 'Mudar'], ['pausa', 'Pausa', 'Com pausa, das 12:00 às 13:00', 'Mudar'], ['almoco', 'Configuração do horário', null, null],
        ['folga', 'Folgas', 'Fixas (sábado e domingo)', 'Mudar'], ['hx', 'Hora extra', 'Padrão do sistema', 'Mudar'], ['tol', 'Tolerâncias', 'CLT art. 58: até 5 min por marcação e 10 por dia', 'Mudar'],
        ['fech', 'Virada do dia', 'Diurno: fechamento às 03:00', 'Mudar'], ['dsr', 'DSR', 'Padrão do sistema', null]], 'linhas com o valor atual');
      eq([r.fora, r.almoco, r.abertas, r.bt], [[], ['Almoço livre', 'Compensado'], [], [true, true]], 'tudo na tela, almoço com as duas opções, nada aberto, botões na tela');
      // "Mudar" abre só aquela configuração; abrir outra fecha a primeira; "Fechar" fecha
      await p.click('[data-a=cfm][data-k=hx][data-i="0"]');
      eq(await p.evaluate(() => [[...document.querySelectorAll('#wc0 .cfe')].map(e => e.closest('.cfr').dataset.cr), document.querySelector('[data-a=cfm][data-k=hx]').getAttribute('aria-expanded'), !!document.querySelector('#wc0 input[name=hx0]')]), [['hx'], 'true', true], 'hora extra aberta');
      await p.click('[data-a=cfm][data-k=tol][data-i="0"]');
      eq(await p.evaluate(() => [...document.querySelectorAll('#wc0 .cfe')].map(e => e.closest('.cfr').dataset.cr)), ['tol'], 'abrir tolerâncias fecha a hora extra');
      eq(await p.locator('[data-a=cfm][data-k=tol][data-i="0"]').innerText(), 'Fechar', 'botão vira Fechar');
      await p.click('[data-a=cfm][data-k=tol][data-i="0"]');
      eq(await p.evaluate(() => document.querySelectorAll('#wc0 .cfe').length), 0, 'Fechar fecha');
    },
  },
  {
    name: 'passo 2 em janela estreita (1100 px) e no celular: nome, pausa, configuração do horário, folgas, hora extra, tolerâncias, virada do dia e DSR, nessa ordem, sem rolagem lateral',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const r = await p.evaluate(() => { const rows = [...document.querySelectorAll('#wc0 .cfr')]; return [rows.map(r => r.dataset.cr), rows.map(r => r.getBoundingClientRect().top + scrollY)]; });
      eq(r[0], ['nome', 'pausa', 'almoco', 'folga', 'hx', 'tol', 'fech', 'dsr'], 'ordem das linhas');
      assert(r[1].every((v, i) => !i || v > r[1][i - 1]), 'uma embaixo da outra: ' + r[1].map(Math.round).join(' < '));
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
