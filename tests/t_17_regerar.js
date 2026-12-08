// M9: depois de gerar, qualquer mudança nos dados volta a conclusão para pendente e o Conferir pede para gerar de novo.
const { base, fillB, download, assert, eq } = require('./lib');
const st = p => p.evaluate(() => [S.done, !!document.querySelector('#regen'), document.querySelector('#pq').textContent.includes('100%')]);

module.exports = [
  {
    name: 'M9: editar a empresa depois de gerar pede para gerar de novo; desfazer a mudança volta a concluído',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => show(2));
      assert(await download(p, () => p.click('[data-a=gen]')), 'xlsx não foi baixado');
      await p.evaluate(() => { document.querySelectorAll('.fimw.on').forEach(m => m.classList.remove('on')); show(2); });
      eq(await st(p), [1, false, true], 'concluído após gerar');
      await p.evaluate(() => show(0));
      await fillB(p, 'input[data-l=e][data-k=empresa]', 'Outra Empresa');
      await p.evaluate(() => show(2));
      eq(await st(p), [0, true, false], 'pendente após editar');
      assert((await p.locator('#regen').innerText()).includes('Escala5x2_Acao_Cia_Ltda.xlsx'), 'aviso cita o arquivo antigo');
      await p.evaluate(() => show(0));
      await fillB(p, 'input[data-l=e][data-k=empresa]', 'Ação & Cia Ltda');
      await p.evaluate(() => show(2));
      eq(await st(p), [1, false, true], 'desfeito: concluído de novo');
    },
  },
  {
    name: 'M9: abrir um horário para editar ou mudar um funcionário volta a pendente; gerar de novo conclui',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => show(2));
      await download(p, () => p.click('[data-a=gen]'));
      await p.evaluate(() => { document.querySelectorAll('.fimw.on').forEach(m => m.classList.remove('on')); show(1); });
      await p.click('[data-a=we][data-i="0"]');
      eq((await st(p))[0], 0, 'editar horário');
      await p.click('[data-a=wn][data-i="0"]'); await p.click('[data-a=wn][data-i="0"]');
      await fillB(p, 'input.fnm[data-i="0"]', 'Maria C. Souza');
      await p.click('[data-a=wf][data-i="0"]');
      await p.evaluate(() => show(2));
      eq(await st(p), [0, true, false], 'pendente');
      await download(p, () => p.click('[data-a=gen]'));
      await p.evaluate(() => { document.querySelectorAll('.fimw.on').forEach(m => m.classList.remove('on')); show(2); });
      eq(await st(p), [1, false, true], 'gerado de novo');
    },
  },
  {
    name: 'M9: estado antigo concluído (sem assinatura) continua concluído até a primeira mudança',
    fn: async ({ open }) => {
      const s = base(); s.done = 1;
      const { p } = await open({ state: s });
      await p.evaluate(() => show(2));
      eq(await st(p), [1, false, true], 'concluído');
      await p.evaluate(() => show(0));
      await fillB(p, 'input[data-l=e][data-k=resp]', 'Bruno');
      await p.evaluate(() => show(2));
      eq(await st(p), [0, true, false], 'pendente');
    },
  },
];
