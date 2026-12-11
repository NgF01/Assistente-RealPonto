// Passo 2 do horário em lista ("Deseja acrescentar ou mudar as configurações do horário?"): cada configuração com o valor atual e "Mudar".
// A pausa vem do passo 1 (em branco = sem pausa); "Sem pausa" tira a pausa; "Com pausa" sem os horários avisa e volta ao passo 1.
const { base, H, fillB, assert, eq } = require('./lib');

const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };
const val = (p, k) => p.locator(`#wc0 [data-cr=${k}] .cfv`).innerText();

module.exports = [
  {
    name: 'passo 2: pausa em branco no passo 1 vira "Sem pausa"; "Com pausa" sem os horários avisa e volta ao passo 1; com a pausa, a configuração do horário é obrigatória',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1, p1: '', p2: '', almoco: '' }); s.act = 0;
      const { p } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      await p.evaluate(() => show(1)); await quieto(p);
      await tap('[data-a=wn][data-i="0"]');
      eq([await val(p, 'pausa'), await val(p, 'almoco'), await p.evaluate(() => S.hor[0].semPausa)], ['Sem pausa', 'Não se aplica: este horário não tem pausa.', true], 'pausa em branco: sem pausa');
      // "Com pausa" sem os horários: aviso na linha e o "Próximo passo" não avança
      await tap('[data-a=cfm][data-k=pausa][data-i="0"]');
      await tap('#wc0 input[name=semPausa0][value="0"]');
      eq(await p.evaluate(() => [S.hor[0].semPausa, document.querySelector('#wc0 [data-cr=pausa] .msg').textContent]), [false, 'Informe a saída e a volta da pausa no passo 1. Voltar ao passo 1'], 'com pausa, sem os horários');
      await tap('[data-a=wn][data-i="0"]');
      eq([await p.locator('#wm0').innerText(), await p.evaluate(() => S.hor[0].pg)], ['Este horário está com pausa, mas faltam a saída e a volta dela. Volte ao passo 1 e informe a pausa, ou escolha "Sem pausa".', 2], 'não avança sem a pausa');
      // "Voltar ao passo 1" da linha: informa a pausa e volta
      await tap('#wc0 [data-cr=pausa] .msg [data-a=wb]');
      eq(await p.evaluate(() => S.hor[0].pg), 1, 'de volta ao passo 1');
      await fillB(p, '#wc0 input[data-l=h][data-k=p1]', '12:00'); await fillB(p, '#wc0 input[data-l=h][data-k=p2]', '13:00');
      await tap('[data-a=wn][data-i="0"]');
      eq([await val(p, 'pausa'), await p.evaluate(() => [...document.querySelectorAll('#wc0 [data-cr=almoco] input[name=almoco0]')].length)], ['Com pausa, das 12:00 às 13:00', 2], 'com a pausa do passo 1');
      // com pausa, a configuração do horário (almoço livre ou compensado) é obrigatória
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'Escolha a configuração do horário: almoço livre ou compensado.', 'configuração do horário obrigatória');
      await tap('#wc0 input[name=almoco0][value=Livre]');
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, S.hor[0].almoco, S.hor[0].semPausa]), [3, 'Livre', false], 'avançou ao passo 3');
    },
  },
  {
    name: 'passo 2: "Sem pausa" tira a pausa do horário; o nome muda a aba na hora; erro de hora extra reabre a linha "Hora extra"',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      await p.evaluate(() => show(1)); await quieto(p);
      // "Sem pausa": a pausa sai do horário (também dos dias diferentes) e a configuração do horário deixa de se aplicar
      await p.evaluate(() => { S.hor[0].ov = { 4: { ent: '08:00', p1: '12:00', p2: '13:00', sai: '16:00' } }; save(); rs(1); });
      await tap('[data-a=cfm][data-k=pausa][data-i="0"]');
      await tap('#wc0 input[name=semPausa0][value="1"]');
      eq(await p.evaluate(() => [S.hor[0].semPausa, S.hor[0].p1, S.hor[0].p2, S.hor[0].ov[4].p1, S.hor[0].ov[4].p2]), [true, '', '', '', ''], 'sem pausa no horário e no dia diferente');
      eq([await val(p, 'pausa'), await val(p, 'almoco')], ['Sem pausa', 'Não se aplica: este horário não tem pausa.'], 'linhas da pausa e da configuração');
      // nome: a aba e a linha mudam enquanto se digita
      await tap('[data-a=cfm][data-k=nome][data-i="0"]');
      await p.fill('#wc0 input[data-k=apelido]', 'Turno A');
      eq([await p.locator('#ht0 b').innerText(), await val(p, 'nome'), await p.evaluate(() => S.hor[0].apelido)], ['Turno A', 'Turno A', 'Turno A'], 'nome na aba e na linha');
      // hora extra fora da faixa: o "Próximo passo" reabre a linha com os percentuais
      await tap('[data-a=cfm][data-k=hx][data-i="0"]');
      await tap('#wc0 input[name=hx0][value=alterar]');
      await fillB(p, '#wc0 input[data-k=hx1]', '40');
      await tap('[data-a=cfm][data-k=hx][data-i="0"]'); // fecha
      eq(await p.evaluate(() => document.querySelectorAll('#wc0 .cfe').length), 0, 'linha fechada');
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [document.querySelector('#wm0').textContent, [...document.querySelectorAll('#wc0 .cfe')].map(e => e.closest('.cfr').dataset.cr), S.hor[0].pg]),
        ['Informe os percentuais de hora extra entre 50% e 300% (o mínimo legal é 50%).', ['hx'], 2], 'erro reabre a hora extra');
      await fillB(p, '#wc0 input[data-k=hx1]', '50');
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 3, 'avançou ao passo 3');
    },
  },
];
