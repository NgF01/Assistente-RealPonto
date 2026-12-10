// Abas dos horários (pedido do cliente): uma aba por horário, com número, nome e situação, e "+ Adicionar outro horário" na mesma faixa.
// Só o horário da aba escolhida aparece. Horário novo abre na sua aba, no passo 1, com o cartão no topo da tela.
const { base, H, setSel, assert, eq } = require('./lib');

const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };
// estado com 3 horários: 1 concluído, 2 pendente (escolhido), 3 pendente e vazio
const tres = (act = 1) => { const s = base(); s.max = 1; s.hor = [H({ apelido: 'Administrativo' }), H({ id: '2', fin: false, apelido: 'Turno noite' }), H({ id: '3', fin: false, apelido: '', ent: '', p1: '', p2: '', sai: '' })]; s.act = act; return s; };
const abas = p => p.evaluate(() => {
  const l = document.querySelector('#htl'), ts = [...l.querySelectorAll('[role=tab]')], pn = document.querySelector('#hp');
  return { lista: [l.getAttribute('role'), l.getAttribute('aria-label')], textos: ts.map(t => t.textContent), sel: ts.map(t => t.getAttribute('aria-selected')), tab: ts.map(t => t.tabIndex),
    ctl: ts.map(t => t.getAttribute('aria-controls')), painel: [pn.getAttribute('role'), pn.getAttribute('aria-labelledby')], cartoes: [...pn.querySelectorAll('.card')].map(c => c.id || 'resumo') };
});

module.exports = [
  {
    name: 'abas: uma por horário, com número, nome e situação; só o horário escolhido aparece; abrir um concluído mostra o resumo sem reabri-lo',
    fn: async ({ open }) => {
      const { p } = await open({ state: tres(1) });
      await p.evaluate(() => show(1)); await quieto(p);
      eq(await abas(p), { lista: ['tablist', 'Horários'], textos: ['1Administrativo✓ Concluído', '2Turno noitePendente', '3Horário 3Pendente'], sel: ['false', 'true', 'false'], tab: [-1, 0, -1],
        ctl: ['hp', 'hp', 'hp'], painel: ['tabpanel', 'ht1'], cartoes: ['wc1'] }, 'abas e painel do horário 2');
      // "+ Adicionar outro horário" fica na faixa das abas (um só na página)
      eq(await p.evaluate(() => [document.querySelectorAll('#ah').length, !!document.querySelector('.htabs > #ah')]), [1, true], 'botão de adicionar na faixa');
      // aba do horário 1 (concluído): resumo com Editar; ver não reabre o horário
      await p.click('#ht0');
      const r = await abas(p);
      eq([r.sel, r.painel[1], r.cartoes], [['true', 'false', 'false'], 'ht0', ['resumo']], 'aba 1 escolhida, com o resumo');
      eq(await p.evaluate(() => [!!document.querySelector('#hp [data-a=we][data-i="0"]'), S.hor[0].fin, JSON.parse(localStorage.getItem('e52b')).act]), [true, true, 0], 'Editar no resumo; continua concluído; escolha salva');
    },
  },
  {
    name: 'abas: "+ Adicionar outro horário" abre o novo na sua aba, no passo 1, com o cartão no topo; concluir o último deixa o resumo dele',
    fn: async ({ open }) => {
      const s = base(); s.max = 1;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('#ah'); await quieto(p);
      const r = await abas(p);
      eq([r.textos.length, r.sel, r.cartoes], [2, ['false', 'true'], ['wc1']], 'aba nova escolhida, com o assistente');
      const t = await p.evaluate(() => ({ passo: document.querySelector('#wc1 .wz .cu').textContent, dist: Math.round(document.querySelector('#wc1').getBoundingClientRect().top - document.querySelector('.stw').getBoundingClientRect().bottom) }));
      assert(t.passo.includes('Grade'), 'passo 1: ' + t.passo);
      assert(t.dist >= 0 && t.dist <= 30, 'cartão do horário novo logo abaixo do cabeçalho fixo: ' + t.dist + ' px');
      // preenche e conclui o horário 2: sem outro pendente, a aba fica nele, agora concluído
      await setSel(p, 'select[data-l=m][data-i="1"]', '0');
      await p.click('[data-a=wn][data-i="1"]'); await p.click('[data-a=wn][data-i="1"]');
      await p.fill('#fm1', '0789'); await p.fill('#fn1', 'Zeca Souza'); await p.click('[data-a=addfn][data-i="1"]');
      await p.click('[data-a=wf][data-i="1"]'); await quieto(p);
      const f = await abas(p);
      eq([f.sel, f.textos[1], f.cartoes], [['false', 'true'], '2Comercial✓ Concluído', ['resumo']], 'horário 2 concluído, com o resumo');
    },
  },
  {
    name: 'abas: concluir um horário passa para o próximo pendente, no passo 1',
    fn: async ({ open }) => {
      const s = tres(0); s.hor[0] = H({ fin: false, pg: 3, apelido: 'Administrativo' });
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('[data-a=wf][data-i="0"]'); await quieto(p);
      const r = await abas(p);
      eq([r.sel, r.textos[0], r.cartoes], [['false', 'true', 'false'], '1Administrativo✓ Concluído', ['wc1']], 'aba do horário 2, com o assistente');
      eq(await p.evaluate(() => [S.act, document.querySelector('#wc1 .wz .cu').textContent.includes('Grade')]), [1, true], 'passo 1 do horário 2');
    },
  },
  {
    name: 'abas pelo teclado: setas, Home e End escolhem a aba e levam o foco a ela',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: tres(0) });
      await p.evaluate(() => show(1)); await quieto(p);
      const st = () => p.evaluate(() => [document.activeElement.id, S.act, document.querySelector('#hp').getAttribute('aria-labelledby')]);
      await p.focus('#ht0');
      await p.keyboard.press('ArrowRight'); eq(await st(), ['ht1', 1, 'ht1'], 'seta para a direita');
      await p.keyboard.press('End'); eq(await st(), ['ht2', 2, 'ht2'], 'End');
      await p.keyboard.press('ArrowRight'); eq(await st(), ['ht0', 0, 'ht0'], 'depois da última, volta à primeira');
      await p.keyboard.press('ArrowLeft'); eq(await st(), ['ht2', 2, 'ht2'], 'seta para a esquerda na primeira vai à última');
      await p.keyboard.press('Home'); eq(await st(), ['ht0', 0, 'ht0'], 'Home');
    },
  },
  {
    name: 'abas: remover o horário da aba escolhida deixa escolhido um horário que existe',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; s.hor.push(H({ id: '2', apelido: 'Turno' })); s.act = 1;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(1)); await quieto(p);
      await p.click('[data-a=rh][data-i="1"]'); await p.click('[data-cf="1"]'); await quieto(p);
      const r = await abas(p);
      eq([r.textos, r.sel, r.painel[1], r.cartoes], [['1Administrativo✓ Concluído'], ['true'], 'ht0', ['resumo']], 'só o horário 1, escolhido');
    },
  },
];
