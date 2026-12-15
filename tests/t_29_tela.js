// Horários sem descer a tela (pedido do cliente): o passo 1 do horário é só a grade (planilha), preenchida direto, com a barra de criação
// (modelo pronto e limpar) e o total; no computador, tudo numa tela, com o "Próximo passo" sempre visível.
// O passo 2 é uma lista de configurações, cada uma com o valor atual e "Mudar" (uma aberta por vez); cabe numa tela no computador.
const { base, H, assert, eq } = require('./lib');

// espera a rolagem suave terminar
const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };
// elementos visíveis do cartão do horário que saem da largura dele. O body tem overflow-x:hidden, então o scrollWidth da página
// não acusa o que vaza do cartão. Ficam de fora os que estão dentro de um contêiner com rolagem ou corte próprio (overflow-x).
const vaza = p => p.evaluate(() => {
  const card = document.querySelector('#wc0'), cb = card.getBoundingClientRect(), out = [];
  for (const e of card.querySelectorAll('*')) {
    if (!e.getClientRects().length) continue;
    const st = getComputedStyle(e); if (st.visibility == 'hidden') continue;
    let a = e.parentElement, corta = false;
    while (a && a !== card) { if (getComputedStyle(a).overflowX != 'visible') { corta = true; break; } a = a.parentElement; }
    if (corta) continue;
    const b = e.getBoundingClientRect(); if (!b.width && !b.height) continue;
    if (b.left < cb.left - 1 || b.right > cb.right + 1) out.push(e.tagName.toLowerCase() + (typeof e.className == 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ` (${Math.round(b.left)} a ${Math.round(b.right)}; cartão ${Math.round(cb.left)} a ${Math.round(cb.right)})`);
  }
  return out;
});

module.exports = [
  {
    name: 'passo 1 no computador (1366x900): só a grade, na largura do cartão, tudo na tela; cada dia é digitado sem a tela rolar',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      // "← Voltar" do passo 2 leva ao passo 1 e ancora o cartão abaixo do cabeçalho fixo
      await p.click('[data-a=wb][data-i="0"]'); await quieto(p);
      const r = await p.evaluate(() => {
        const R = q => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width }; };
        // área útil: do cabeçalho fixo até o rodapé dos botões (ou até o fim da tela, se o rodapé estiver abaixo dela)
        const topo = document.querySelector('.stw').getBoundingClientRect().bottom, rod = Math.min(innerHeight, document.querySelector('#wc0 .wb').getBoundingClientRect().top);
        const itens = { titulo: '#wc0 .ch b', modelo: '#wc0 .gbar .cs-b', limpar: '#wc0 [data-a=clr]', limite: '#pw0 .okk' };
        const fora = Object.entries(itens).filter(([, q]) => { const b = R(q); return !b || b.t < topo - 1 || b.b > rod + 1; }).map(([k]) => k);
        const linhas = [...document.querySelectorAll('#wc0 table.gr tr')];
        linhas.forEach((tr, j) => { const b = tr.getBoundingClientRect(); if (b.top < topo - 1 || b.bottom > rod + 1) fora.push('linha ' + j); });
        const card = document.querySelector('#wc0'), cs = getComputedStyle(card), larg = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const bt = R('#wc0 [data-a=wn]');
        return { fora, alt: linhas.slice(1, 8).map(tr => Math.round(tr.getBoundingClientRect().height)), cab: [...linhas[0].children].map(c => c.textContent),
          largura: Math.round(R('#wc0 table.gr').w) >= Math.round(larg) - 2, campos: document.querySelectorAll('#wc0 input[data-l=h][data-tm]').length, botao: bt.t >= 0 && bt.b <= innerHeight, y: scrollY };
      });
      eq(r.fora, [], 'tudo entre o cabeçalho fixo e o rodapé dos botões');
      eq(r.cab, ['Dia', 'Entrada 1', 'Saída 1', 'Entrada 2', 'Saída 2', 'Carga', 'Ações'], 'colunas da grade, com Ações na lateral');
      eq([r.largura, r.campos, r.botao], [true, 0, true], 'a grade ocupa a largura do cartão, sem campos fora dela, e o "Próximo passo" na tela');
      // as 7 linhas da semana com a mesma altura (o "+" da folga não aumenta a linha)
      assert(Math.max(...r.alt) - Math.min(...r.alt) <= 2, 'alturas das linhas: ' + r.alt.join(', '));
      // digitar a entrada de segunda muda só a segunda (cada dia é digitado), e a tela não rola
      await p.click('#wc0 input.ce[data-d="0"][data-k=ent]'); await p.keyboard.type('0730'); await p.keyboard.press('Tab');
      await p.waitForTimeout(150);
      eq(await p.evaluate(() => [S.hor[0].dv[0].ent, document.getElementById('cg0_0').textContent, document.querySelector('#wc0 input.ce[data-d="1"][data-k=ent]').value, document.getElementById('tt0').textContent]), ['07:30', '08:54', '08:00', '42:30'], 'segunda com a nova entrada; terça igual; total acompanha');
      eq(await p.evaluate(() => scrollY), r.y, 'a tela não rolou');
    },
  },
  {
    name: 'passo 1 em janela estreita (1100 px) e no celular: barra de criação antes da grade, cada campo com o nome visível, sem rolagem lateral e nada saindo do cartão',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const y = await p.evaluate(() => ['#wc0 .gbar', '#wc0 input.ce[data-d="0"][data-k=ent]', '#wc0 input.ce[data-d="4"][data-k=sai]', '#tt0'].map(q => document.querySelector(q).getBoundingClientRect().top + scrollY));
      assert(y.every((v, i) => !i || v > y[i - 1]), 'ordem de cima para baixo: ' + y.map(Math.round).join(' < '));
      eq(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
      eq(await vaza(p), [], 'nada sai do cartão (barra de criação e grade)');
      // cada campo de hora com o nome visível: no computador, a coluna da grade; no celular, a legenda no cartão do dia
      const nomes = await p.evaluate(() => [0, 4].map(d => [...document.querySelectorAll(`#wc0 input.ce[data-d="${d}"]`)].map(e => {
        const l = e.closest('label'), sm = l && l.querySelector('small');
        if (sm) return sm.getClientRects().length && sm.getBoundingClientRect().bottom <= e.getBoundingClientRect().top + 1 ? sm.textContent : 'legenda escondida';
        const td = e.closest('td'), th = td && td.closest('table').querySelector('tr').children[td.cellIndex];
        return th ? th.textContent : 'sem nome visível';
      })));
      eq(nomes, [0, 1].map(() => ['Entrada 1', 'Saída 1', 'Entrada 2', 'Saída 2']), 'nome visível de cada campo (segunda e sexta)');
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
    name: 'passo 2 no computador (1366x900): "Mudar" rola a tela até a configuração aberta ficar inteira entre o cabeçalho e os botões; a que já cabe não mexe na tela',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const casos = [['folga', { folga: 'rotativas' }], ['hx', { hx: 'alterar' }], ['tol', {}], ['fech', { ent: '22:00', p1: '02:00', p2: '03:00', sai: '05:24', fech: '12:00' }], ['pausa', {}]];
      for (const [k, o] of casos) {
        const s = base(); s.max = 1; s.hor[0] = H(Object.assign({ fin: false, pg: 1 }, o)); s.act = 0;
        const { p, ctx, errs } = await open({ state: s });
        await p.evaluate(() => show(1)); await quieto(p);
        await p.click('[data-a=wn][data-i="0"]'); await quieto(p);
        const y0 = await p.evaluate(() => scrollY);
        await p.click(`[data-a=cfm][data-k=${k}][data-i="0"]`); await p.waitForTimeout(150); await quieto(p);
        const r = await p.evaluate(k => {
          const topo = document.querySelector('.stw').getBoundingClientRect().bottom, rod = Math.min(innerHeight, document.querySelector('#wc0 .wb').getBoundingClientRect().top);
          const b = document.querySelector(`#wc0 [data-cr=${k}]`).getBoundingClientRect();
          return { aberta: !!document.querySelector(`#wc0 [data-cr=${k}] .cfe`), inteira: b.top >= topo - 1 && b.bottom <= rod + 1, y: scrollY, medidas: [Math.round(topo), Math.round(b.top), Math.round(b.bottom), Math.round(rod)] };
        }, k);
        eq([r.aberta, r.inteira], [true, true], k + ': aberta e inteira na tela (cabeçalho, topo, fim, botões: ' + r.medidas.join(', ') + ')');
        if (k == 'pausa') eq(r.y, y0, 'pausa: já cabia, a tela não rolou');
        else assert(r.y > y0, k + ': a tela rolou (' + y0 + ' para ' + r.y + ')');
        eq(errs, [], k + ': sem erro na página');
        await ctx.close();
      }
    },
  },
  {
    name: 'passo 2 em janela estreita (1100 px) e no celular: nome, pausa, configuração do horário, folgas, hora extra, tolerâncias, virada do dia e DSR, nessa ordem, sem rolagem lateral e nada saindo do cartão',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      if (vp == 'desktop') await p.setViewportSize({ width: 1100, height: 900 });
      await p.evaluate(() => show(1)); await quieto(p);
      const r = await p.evaluate(() => { const rows = [...document.querySelectorAll('#wc0 .cfr')]; return [rows.map(r => r.dataset.cr), rows.map(r => r.getBoundingClientRect().top + scrollY)]; });
      eq(r[0], ['nome', 'pausa', 'almoco', 'folga', 'hx', 'tol', 'fech', 'dsr'], 'ordem das linhas');
      assert(r[1].every((v, i) => !i || v > r[1][i - 1]), 'uma embaixo da outra: ' + r[1].map(Math.round).join(' < '));
      eq(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
      eq(await vaza(p), [], 'nada sai do cartão (lista de configurações)');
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
