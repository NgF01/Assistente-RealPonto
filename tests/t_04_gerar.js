// C2: gerar o arquivo sempre revalida todas as etapas (nunca falha nem exporta dado incompleto).
const { base, H, fillB, download, assert, eq } = require('./lib');
const msg = p => p.locator('#done .msg').innerText();

module.exports = [
  {
    name: 'C2: horário editado e incompleto bloqueia a geração com mensagem (sem erro de JS)',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.click('[data-a=edh]');
      await fillB(p, '#c1 input.ce[data-d="0"][data-k=ent]', ''); // entrada de segunda apagada na grade
      await p.click('#stp a[data-g="2"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      eq(x, null, 'não pode baixar arquivo');
      assert((await msg(p)).includes('Falta concluir o Horário 1'), 'mensagem: ' + await msg(p));
      assert(await p.isVisible('#c2 > .msg'), 'aviso no topo do Conferir');
      await p.click('#done .msg [data-g="1"]');
      assert(await p.isVisible('#s1'), 'botão leva à etapa 2');
    },
  },
  {
    name: 'C2: empresa apagada depois de chegar ao Conferir bloqueia a geração',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.click('#stp a[data-g="0"]');
      await fillB(p, 'input[data-l=e][data-k=empresa]', '');
      await p.click('#stp a[data-g="2"]');
      eq(await download(p, () => p.click('[data-a=gen]')), null, 'não pode baixar');
      assert((await msg(p)).includes('Informe o nome da empresa'), 'mensagem');
    },
  },
  {
    name: 'C2: o .csv da tela final também revalida',
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      assert(await download(p, () => p.click('[data-a=gen]')), 'xlsx válido deve baixar');
      await p.evaluate(() => { S.fun.push({ mat: '0123', nome: 'Duplicada', h: '1' }); });
      eq(await download(p, () => p.click('#fim [data-a=csv]')), null, 'csv não pode baixar');
      assert((await msg(p)).includes('matrícula repetida'), 'mensagem: ' + await msg(p));
    },
  },
];
