// M12: acessibilidade (teclado, papéis ARIA, foco).
const { base, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'M12a: stepper alcançável pelo Tab, com etapa atual/bloqueada anunciada, e Enter/Espaço navegam',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1;
      const { p } = await open({ state: s });
      await p.evaluate(() => { window.__go = []; const o = window.show; window.show = i => { __go.push(i); return o(i) }; });
      eq(await p.evaluate(() => [...document.querySelectorAll('#stp a[data-g]')].map(a => [a.getAttribute('role'), a.tabIndex, a.getAttribute('aria-label'), a.getAttribute('aria-current'), a.getAttribute('aria-disabled')])),
        [['button', 0, 'Etapa 1: Empresa, concluída', null, null], ['button', 0, 'Etapa 2: Horários', 'step', null], ['button', -1, 'Etapa 3: Conferir, bloqueada', null, 'true']], 'atributos');
      // Tab a partir do início chega ao item "Empresa" do stepper
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      let ok = false;
      for (let k = 0; k < 40 && !ok; k++) { await p.keyboard.press('Tab'); ok = await p.evaluate(() => document.activeElement.matches('#stp a[data-g="0"]')); }
      assert(ok, 'Tab não chegou ao stepper');
      await p.keyboard.press('Enter');
      await p.evaluate(() => { const a = document.querySelector('#stp a[data-g="1"]'); a.focus(); });
      await p.keyboard.press(' ');
      eq(await p.evaluate(() => __go), [0, 1], 'Enter e Espaço navegam');
    },
  },
];
module.exports.push({
  name: 'M12b: seletor customizado com nome do campo, listbox/option, setas, Enter e Escape',
  vp: ['desktop'],
  fn: async ({ open }) => {
    const { p } = await open({ state: base() });
    await p.evaluate(() => show(0)); await p.waitForTimeout(80);
    const B = '.cs:has(select[data-k=sis]) .cs-b';
    const info = () => p.evaluate(B => { const b = document.querySelector(B), l = document.getElementById(b.getAttribute('aria-controls')); return { lab: b.getAttribute('aria-label'), pop: b.getAttribute('aria-haspopup'), exp: b.getAttribute('aria-expanded'), ad: b.getAttribute('aria-activedescendant') && document.getElementById(b.getAttribute('aria-activedescendant')).textContent, role: l.getAttribute('role'), lname: l.getAttribute('aria-label'), opts: [...l.children].map(o => o.getAttribute('role') + (o.getAttribute('aria-selected') == 'true' ? '*' : '')) }; }, B);
    eq(await info(), { lab: 'Qual sistema de ponto você utiliza?: RHiD', pop: 'listbox', exp: 'false', ad: null, role: 'listbox', lname: 'Qual sistema de ponto você utiliza?', opts: ['option', 'option*', 'option', 'option', 'option'] }, 'atributos');
    await p.focus(B); await p.keyboard.press('Enter');
    eq(await info().then(r => [r.exp, r.ad]), ['true', 'RHiD'], 'abre no item atual');
    await p.keyboard.press('ArrowDown');
    eq(await info().then(r => r.ad), 'iPonto Plus', 'seta move o item ativo');
    eq(await p.evaluate(() => S.emp.sis), 'rhid', 'ainda não escolheu');
    await p.keyboard.press('Enter');
    eq(await p.evaluate(() => S.emp.sis), 'iponto', 'Enter escolhe');
    eq((await info()).exp, 'false', 'fecha após escolher');
    await p.focus(B); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape');
    eq([(await info()).exp, await p.evaluate(() => S.emp.sis)], ['false', 'iponto'], 'Escape fecha sem mudar');
  },
});
module.exports.push({
  name: 'M12b: todos os seletores visíveis (empresa, grade, configuração, funcionários) têm nome',
  fn: async ({ open }) => {
    const s = base(); s.hor.push(require('./lib').H({ id: '2' })); s.hor[0].fin = false; s.act = 0;
    const { p } = await open({ state: s });
    const sem = [];
    for (const [g, pg] of [[0, 1], [1, 1], [1, 2], [1, 3]]) {
      await p.evaluate(([g, pg]) => { S.hor[0].pg = pg; show(g); }, [g, pg]); await p.waitForTimeout(80);
      sem.push(...await p.evaluate(() => [...document.querySelectorAll('select, .cs-b')].filter(e => e.offsetParent || (e.tagName == 'SELECT' && !e.classList.contains('cs-n') && e.getClientRects().length)).filter(e => !(e.getAttribute('aria-label') || (e.labels && e.labels.length) || e.closest('label'))).map(e => e.outerHTML.slice(0, 80))));
    }
    eq(sem, [], 'seletores sem nome');
  },
});
// M12c: modais
const dlg = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const h = e.getAttribute('aria-labelledby'); return { role: e.getAttribute('role'), modal: e.getAttribute('aria-modal'), nome: h && document.getElementById(h) ? document.getElementById(h).textContent.trim() : null, dentro: e.contains(document.activeElement) }; }, sel);
const ativo = p => p.evaluate(() => { const a = document.activeElement; return a ? (a.id ? '#' + a.id : a.dataset && a.dataset.cf ? 'cf' + a.dataset.cf : a.dataset && a.dataset.a ? 'a:' + a.dataset.a : a.tagName) : null; });
module.exports.push(
  {
    name: 'M12c: askC é diálogo, foca Cancelar, Tab fica dentro, Escape cancela e o foco volta ao botão',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor.push(require('./lib').H({ id: '2', apelido: 'Turno' })); s.act = 1; // aba do horário 2
      const { p } = await open({ state: s });
      await p.focus('[data-a=rh][data-i="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
      eq(await dlg(p, '.fimw.on'), { role: 'dialog', modal: 'true', nome: 'Confirmar', dentro: true }, 'diálogo');
      eq(await ativo(p), 'cf0', 'foco em Cancelar');
      await p.keyboard.press('Tab'); eq(await ativo(p), 'cf1', 'Tab vai a Confirmar');
      await p.keyboard.press('Tab'); eq(await ativo(p), 'cf0', 'Tab volta ao início (preso)');
      await p.keyboard.press('Shift+Tab'); eq(await ativo(p), 'cf1', 'Shift+Tab vai ao fim');
      await p.keyboard.press('Escape'); await p.waitForTimeout(50);
      eq(await p.evaluate(() => [!!document.querySelector('.fimw.on'), S.hor.length]), [false, 2], 'Escape cancela');
      eq(await p.evaluate(() => document.activeElement.matches('[data-a=rh][data-i="1"]')), true, 'foco volta ao botão Remover');
    },
  },
  {
    name: 'M12c: modal de conclusão é diálogo com foco dentro; Escape fecha e o foco volta ao Gerar',
    fn: async ({ open }) => {
      const { download } = require('./lib');
      const { p } = await open({ state: base() });
      await p.evaluate(() => show(2)); await p.waitForTimeout(50);
      await p.focus('#c2 [data-a=gen]');
      await download(p, () => p.keyboard.press('Enter')); await p.waitForTimeout(150);
      eq(await dlg(p, '#fim'), { role: 'dialog', modal: 'true', nome: 'Tudo pronto, Ana!', dentro: true }, 'diálogo');
      for (let k = 0; k < 12; k++) { await p.keyboard.press('Tab'); assert(await p.evaluate(() => document.querySelector('#fim').contains(document.activeElement)), 'Tab saiu da modal'); }
      await p.keyboard.press('Escape'); await p.waitForTimeout(50);
      eq(await p.evaluate(() => [document.querySelector('#fim').classList.contains('on'), document.activeElement.matches('#c2 [data-a=gen]')]), [false, true], 'fecha e devolve o foco');
    },
  },
  {
    name: 'M12c: material de apoio e orientações são diálogos; Escape fecha e devolve o foco',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.focus('#pdf'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
      eq(await dlg(p, '#mat'), { role: 'dialog', modal: 'true', nome: 'Qual é o seu sistema de ponto?', dentro: true }, 'material');
      for (let k = 0; k < 8; k++) { await p.keyboard.press('Tab'); assert(await p.evaluate(() => document.querySelector('#mat').contains(document.activeElement)), 'Tab saiu do material'); }
      await p.keyboard.press('Escape'); await p.waitForTimeout(50);
      eq([await p.evaluate(() => document.querySelector('#mat').classList.contains('on')), await ativo(p)], [false, '#pdf'], 'material fechado');
      await p.focus('#oi'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
      const d = await dlg(p, '#intro');
      eq([d.role, d.modal, d.dentro, !!d.nome], ['dialog', 'true', true, true], 'orientações');
      await p.keyboard.press('Escape'); await p.waitForTimeout(80);
      eq([await p.evaluate(() => getComputedStyle(document.querySelector('#intro')).display), await ativo(p)], ['none', '#oi'], 'orientações fechadas');
    },
  },
);
// M12d: foco depois de redesenhar
const foco = p => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return 'BODY'; const d = a.dataset || {}; return a.id ? '#' + a.id : d.a ? d.a + ':' + d.i : a.tagName == 'H2' ? 'h2:' + a.closest('section').id : a.classList.contains('q') ? 'q' : a.tagName; });
module.exports.push(
  {
    name: 'M12d: pelo teclado, o foco fica no botão depois de avançar/voltar no assistente e ao adicionar/remover funcionário',
    fn: async ({ open }) => {
      const { H, fillB } = require('./lib');
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.focus('[data-a=wn][data-i="0"]'); await p.keyboard.press('Enter');
      eq([await p.evaluate(() => S.hor[0].pg), await foco(p)], [2, 'wn:0'], 'Próximo');
      await p.keyboard.press('Enter');
      // no passo 3 não há "Próximo": o foco vai para a pergunta do passo
      eq([await p.evaluate(() => S.hor[0].pg), await foco(p), await p.evaluate(() => document.activeElement.textContent)], [3, 'q', 'Quem trabalha neste horário?'], 'passo 3');
      // adicionar pelo botão: o app devolve o foco ao campo matrícula para o próximo cadastro (foco explícito é respeitado)
      await p.fill('#fm0', '777'); await p.fill('#fn0', 'Novo Nome'); await p.focus('[data-a=addfn][data-i="0"]'); await p.keyboard.press('Enter');
      eq([await p.evaluate(() => S.fun.length), await foco(p)], [3, '#fm0'], 'adicionar');
      await p.focus('[data-a=wb][data-i="0"]'); await p.keyboard.press('Enter');
      eq([await p.evaluate(() => S.hor[0].pg), await foco(p)], [2, 'wb:0'], 'Voltar');
      await p.focus('[data-a=wn][data-i="0"]'); await p.keyboard.press('Enter');
      // remover um funcionário pelo teclado: o foco vai para a caixa de seleção da linha que ficou na mesma posição,
      // e não para o "remover" dela (outro Enter apagaria o funcionário seguinte, sem confirmação)
      const caixa = () => p.evaluate(() => { const a = document.activeElement; return a.matches('#c1 .fr input.sk') ? 'caixa: ' + S.fun[+a.dataset.i].nome : a.tagName + '.' + a.className; });
      const qtd = () => p.evaluate(() => S.fun.filter(f => f.nome || f.mat).length);
      eq(await p.evaluate(() => [...document.querySelectorAll('#c1 .fr input.sk')].map(c => S.fun[+c.dataset.i].nome)), ['Maria Conceição', 'João Ávila', 'Novo Nome'], 'lista');
      await p.focus('#c1 .fr [data-a=rf]'); await p.keyboard.press('Enter');
      eq([await qtd(), await caixa()], [2, 'caixa: João Ávila'], 'removida a primeira linha: foco na caixa da linha que ficou no lugar');
      await p.keyboard.press('Enter');
      eq(await qtd(), 2, 'Enter de novo não remove ninguém');
      // a última linha: o foco vai para a que passou a ser a última; lista vazia: pergunta do passo
      await p.evaluate(() => [...document.querySelectorAll('#c1 .fr')].pop().querySelector('[data-a=rf]').focus()); await p.keyboard.press('Enter');
      eq([await qtd(), await caixa()], [1, 'caixa: João Ávila'], 'removida a última linha: foco na nova última');
      await p.focus('#c1 .fr [data-a=rf]'); await p.keyboard.press('Enter');
      eq([await qtd(), await foco(p)], [0, 'q'], 'lista vazia: foco na pergunta do passo');
    },
  },
  {
    name: 'M12d: remover pelo teclado na lista do horário (com outro horário intercalado) e na lista "sem horário": o foco fica na mesma lista, nunca num ✕',
    fn: async ({ open }) => {
      const { H } = require('./lib');
      const s = base(); s.hor.push(H({ id: '2', apelido: 'Outro' }));
      s.fun = [{ mat: '1', nome: 'Órfão A', h: '9' }, { mat: '2', nome: 'Bia', h: '1' }, { mat: '3', nome: 'Xavier', h: '2' }, { mat: '4', nome: 'Caio', h: '1' }, { mat: '5', nome: 'Órfão C', h: '9' }, { mat: '6', nome: 'Ana', h: '1' }];
      s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0; s.max = 1;
      const { p } = await open({ state: s });
      const onde = () => p.evaluate(() => { const a = document.activeElement, r = a.closest('.fr,.orr'); return [a.matches('input.sk') ? 'caixa' : a.matches('.cs-b,select') ? 'horário' : a.dataset.a || a.tagName, (a.closest('#orf,[id^=wc]') || {}).id || '-', r ? S.fun[+r.querySelector('[data-i]').dataset.i].nome : '']; });
      const nomes = () => p.evaluate(() => S.fun.map(f => f.nome).join(','));
      // lista "sem horário": o foco vai para o horário do próximo dela (antes ia para o ✕ da Bia, na lista do horário aberto)
      await p.focus('#orf [data-a=rf]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
      eq([await nomes(), await onde()], ['Bia,Xavier,Caio,Órfão C,Ana', ['horário', 'orf', 'Órfão C']], 'removido o Órfão A');
      await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(50);
      eq(await nomes(), 'Bia,Xavier,Caio,Órfão C,Ana', 'Enter de novo não remove ninguém');
      // lista do horário 1 (Bia, Caio, Ana), com o Xavier, do horário 2, entre eles no cadastro
      await p.focus('#wc0 .fr [data-a=rf]'); await p.keyboard.press('Enter'); await p.waitForTimeout(50);
      eq([await nomes(), await onde()], ['Xavier,Caio,Órfão C,Ana', ['caixa', 'wc0', 'Caio']], 'removida a Bia: foco na caixa do Caio');
      // o último "sem horário": a lista some e o foco vai para o título da etapa
      await p.focus('#orf [data-a=rf]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
      eq([await nomes(), await onde()], ['Xavier,Caio,Ana', ['H2', '-', '']], 'removido o último sem horário');
    },
  },
  {
    name: 'M12d: concluir o horário pelo teclado leva o foco ao título; Continuar leva ao título da etapa seguinte; mouse não muda o foco',
    fn: async ({ open }) => {
      const { H } = require('./lib');
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0;
      const { p } = await open({ state: s });
      await p.focus('[data-a=wf][data-i="0"]'); await p.keyboard.press('Enter');
      eq([await p.evaluate(() => S.hor[0].fin), (await foco(p)) !== 'BODY'], [true, true], 'concluir: foco não se perde');
      await p.focus('[data-n="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(50);
      eq(await foco(p), 'h2:s2', 'Continuar leva ao título do Conferir');
      await p.focus('#stp a[data-g="0"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(50);
      eq(await foco(p), 'h2:s0', 'stepper leva ao título da etapa');
      // mouse: nenhum foco programático
      await p.evaluate(() => { S.hor[0].fin = false; S.hor[0].pg = 1; S.act = 0; show(1); });
      await p.click('[data-a=wn][data-i="0"]');
      eq(await foco(p), 'BODY', 'com mouse o app não move o foco');
    },
  },
);
module.exports.push({
  name: 'M12e: células de hora da grade têm nome "Dia, Coluna"; nenhum campo visível sem nome',
  fn: async ({ open }) => {
    const { H } = require('./lib');
    const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1 }); s.act = 0;
    const { p } = await open({ state: s });
    const nomes = await p.evaluate(() => [...document.querySelectorAll('#c1 input.ce')].filter(e => e.getClientRects().length).map(e => e.getAttribute('aria-label')));
    // os nomes acompanham as colunas da grade: Entrada 1, Saída 1, Entrada 2 e Saída 2
    eq(nomes.slice(0, 4), ['Segunda-feira, Entrada 1', 'Segunda-feira, Saída 1', 'Segunda-feira, Entrada 2', 'Segunda-feira, Saída 2'], 'segunda');
    eq(nomes.length, 20, '5 dias de trabalho x 4 colunas');
    assert(nomes.includes('Sexta-feira, Saída 2'), 'sexta');
    const sem = [];
    for (const [g, pg] of [[0, 1], [1, 1], [1, 2], [1, 3], [2, 1]]) {
      await p.evaluate(([g, pg]) => { if (g == 2) { S.hor[0].fin = true; } else { S.hor[0].fin = false; S.hor[0].pg = pg; S.act = 0; } show(g); }, [g, pg]); await p.waitForTimeout(60);
      sem.push(...(await p.evaluate(() => [...document.querySelectorAll('input,textarea,select')].filter(e => e.getClientRects().length && e.type != 'hidden' && !e.classList.contains('cs-n')).filter(e => !(e.getAttribute('aria-label') || (e.labels && e.labels.length) || e.closest('label') || e.getAttribute('aria-labelledby'))).map(e => e.outerHTML.slice(0, 90)))).map(x => g + '/' + pg + ': ' + x));
    }
    eq(sem, [], 'campos sem nome');
  },
});

module.exports.push({
  name: 'M12f (25a): caixa de seleção e botão de remover de cada funcionário com o nome da pessoa; acompanham a edição na linha',
  fn: async ({ open }) => {
    const s = base(); s.max = 1; s.hor[0].fin = false; s.hor[0].pg = 3; s.act = 0;
    s.fun.push({ mat: '789', nome: '', h: '1' }, { mat: '0999', nome: 'Rita Lima', h: '9' });
    const { p } = await open({ state: s });
    const nomes = () => p.evaluate(() => [...document.querySelectorAll('#c1 .fr')].map(r => [r.querySelector('.sk').getAttribute('aria-label'), r.querySelector('[data-a=rf]').getAttribute('aria-label')]));
    eq(await nomes(), [['Selecionar Maria Conceição', 'Remover Maria Conceição'], ['Selecionar João Ávila', 'Remover João Ávila'], ['Selecionar matrícula 789', 'Remover matrícula 789']], 'nome; sem nome, a matrícula');
    eq(await p.getByRole('checkbox', { name: 'Selecionar Maria Conceição', exact: true }).count(), 1, 'nome acessível calculado pelo navegador');
    eq(await p.evaluate(() => [...document.querySelectorAll('#orf select, #orf [data-a=rf]')].map(e => e.getAttribute('aria-label'))), ['Horário de Rita Lima', 'Remover Rita Lima'], 'lista de sem horário');
    const linha = n => `#c1 .fr:nth-child(${n})`;
    await p.locator(linha(3) + ' input[data-k=nome]').fill('Carlos Souza');
    await p.locator(linha(1) + ' input[data-k=nome]').fill('');
    eq((await nomes()).map(x => x[0]), ['Selecionar matrícula 0123', 'Selecionar João Ávila', 'Selecionar Carlos Souza'], 'acompanha a edição sem redesenhar a lista');
    await p.locator(linha(1) + ' input[data-k=mat]').fill('');
    eq((await nomes())[0], ['Selecionar funcionário 1', 'Remover funcionário 1'], 'sem nome e sem matrícula: o número da linha');
  },
});
