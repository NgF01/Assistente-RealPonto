// Passo 2 do horário em lista ("Deseja acrescentar ou mudar as configurações do horário?"): cada configuração com o valor atual e "Mudar".
// A pausa vem da grade do passo 1: só Entrada 1 e Saída 1 = sem pausa. "Sem pausa" leva a saída final para a Saída 1 e tira a pausa;
// "Com pausa" leva a saída para a Saída 2, e o "Próximo passo" pede a pausa (Saída 1 e Entrada 2) no passo 1.
const { base, H, fillB, assert, eq } = require('./lib');

const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };
const val = (p, k) => p.locator(`#wc0 [data-cr=${k}] .cfv`).innerText();

module.exports = [
  {
    name: 'passo 2: grade só com Entrada 1 e Saída 1 vira "Sem pausa"; "Com pausa" leva a saída para a Saída 2, avisa e volta ao passo 1; com a pausa, a configuração do horário é obrigatória',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1, ent: '', p1: '', p2: '', sai: '', almoco: '' }); s.act = 0;
      const { p } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      const copia = () => tap(vp == 'mobile' ? '[data-a=cpd][data-i="0"][data-d="0"]' : '[data-a=cpb][data-i="0"][data-d="0"]');
      const ce = (d, k) => `#wc0 input.ce[data-d="${d}"][data-k=${k}]`;
      await p.evaluate(() => show(1)); await quieto(p);
      // segunda 08:00–14:00 só com Entrada 1 e Saída 1, copiada para os outros dias
      await fillB(p, ce(0, 'ent'), '08:00'); await fillB(p, ce(0, 'p1'), '14:00'); await copia();
      await tap('[data-a=wn][data-i="0"]');
      eq([await val(p, 'pausa'), await val(p, 'almoco'), await p.evaluate(() => S.hor[0].semPausa)], ['Sem pausa', 'Não se aplica: este horário não tem pausa.', true], 'só Entrada 1 e Saída 1: sem pausa');
      // "Com pausa": a saída vai para a Saída 2 e faltam a Saída 1 e a Entrada 2; aviso na linha e o "Próximo passo" não avança
      await tap('[data-a=cfm][data-k=pausa][data-i="0"]');
      await tap('#wc0 input[name=semPausa0][value="0"]');
      eq(await p.evaluate(() => [S.hor[0].semPausa, JSON.stringify(S.hor[0].dv[0]), document.querySelector('#wc0 [data-cr=pausa] .msg').textContent]),
        [false, '{"ent":"08:00","p1":"","p2":"","sai":"14:00"}', 'Informe a saída e a volta da pausa no passo 1. Voltar ao passo 1'], 'com pausa, sem os horários');
      await tap('[data-a=wn][data-i="0"]');
      eq([await p.locator('#wm0').innerText(), await p.evaluate(() => S.hor[0].pg)], ['Este horário está com pausa, mas faltam a saída e a volta dela. Volte ao passo 1 e informe a pausa, ou escolha "Sem pausa".', 2], 'não avança sem a pausa');
      // "Voltar ao passo 1" da linha: a grade mostra a saída na Saída 2; informa a pausa e copia
      await tap('#wc0 [data-cr=pausa] .msg [data-a=wb]');
      eq([await p.evaluate(() => S.hor[0].pg), await p.inputValue(ce(0, 'p1')), await p.inputValue(ce(0, 'sai'))], [1, '', '14:00'], 'de volta à grade');
      await fillB(p, ce(0, 'p1'), '12:00'); await fillB(p, ce(0, 'p2'), '13:00'); await copia();
      await tap('[data-a=wn][data-i="0"]');
      eq([await val(p, 'pausa'), await p.evaluate(() => [...document.querySelectorAll('#wc0 [data-cr=almoco] input[name=almoco0]')].length)], ['Com pausa, das 12:00 às 13:00', 2], 'com a pausa da grade');
      // com pausa, a configuração do horário (almoço livre ou compensado) é obrigatória
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'Escolha a configuração do horário: almoço livre ou compensado.', 'configuração do horário obrigatória');
      await tap('#wc0 input[name=almoco0][value=Livre]');
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => [S.hor[0].pg, S.hor[0].almoco, S.hor[0].semPausa]), [3, 'Livre', false], 'avançou ao passo 3');
    },
  },
  {
    name: 'passo 2: "Sem pausa" tira a pausa da grade (a saída final vai para a Saída 1); o nome muda a aba na hora; erro de hora extra reabre a linha "Hora extra"',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 2 }); s.act = 0;
      const { p } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      await p.evaluate(() => show(1)); await quieto(p);
      // "Sem pausa": a saída final de cada dia vai para a Saída 1 e a pausa sai (também da sexta, que é diferente); a configuração do horário deixa de se aplicar
      await p.evaluate(() => { S.hor[0].dv[4] = { ent: '08:00', p1: '12:00', p2: '13:00', sai: '16:00' }; dvSync(S.hor[0]); save(); rs(1); });
      await tap('[data-a=cfm][data-k=pausa][data-i="0"]');
      await tap('#wc0 input[name=semPausa0][value="1"]');
      eq(await p.evaluate(() => { const h = S.hor[0]; return [h.semPausa, JSON.stringify(h.dv[0]), JSON.stringify(h.dv[4]), h.ent, h.sai, h.p1, h.p2, JSON.stringify(h.ov)]; }),
        [true, '{"ent":"08:00","p1":"17:24","p2":"","sai":""}', '{"ent":"08:00","p1":"16:00","p2":"","sai":""}', '08:00', '17:24', '', '', '{"4":{"ent":"08:00","p1":"","p2":"","sai":"16:00"}}'], 'sem pausa na grade, também na sexta');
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
