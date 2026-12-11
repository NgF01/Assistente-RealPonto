// Grade do passo 1 (pedido do cliente, com imagem de exemplo): só a planilha, preenchida direto, cada dia digitado.
// A grade digitada (dv) é a fonte; o padrão (1º dia de Trabalho), os dias diferentes (ov) e o "sem pausa" saem dela (dvSync).
const { base, H, fillB, setSel, assert, eq } = require('./lib');

const quieto = async p => { let a = -1; for (let k = 0; k < 50; k++) { const b = await p.evaluate(() => scrollY); if (b === a) return; a = b; await p.waitForTimeout(100); } };

module.exports = [
  {
    name: 'grade digitada: estado antigo vira a grade sem mudar a assinatura; padrão, dias diferentes e pausa saem da grade',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(() => {
        const out = {}, J = x => JSON.parse(JSON.stringify(x));
        // estado salvo antes da grade digitada: os dias de Trabalho vêm do padrão e dos dias diferentes, sem contar como correção
        const r1 = J(S); delete r1.hor[0].dv; r1.hor[0].ov = { 4: { ent: '08:00', p1: '12:00', p2: '13:00', sai: '16:00' } };
        const n1 = normS(r1); out.antigo = [n1.S.hor[0].dv.map(d => [d.ent, d.p1, d.p2, d.sai].join(' ')), n1.fx];
        // sem pausa antigo: a saída fica na Saída 1
        const r2 = J(S); delete r2.hor[0].dv; Object.assign(r2.hor[0], { semPausa: true, ent: '07:00', p1: '', p2: '', sai: '13:00' });
        out.semPausaAntigo = normS(r2).S.hor[0].dv[0];
        // grade com formato errado: refeita e conta como correção
        const r3 = J(S); r3.hor[0].dv = 'x'; out.invalida = normS(r3).fx;
        // assinatura dos dados: a grade digitada fica de fora (o padrão e os dias diferentes, que saem dela, entram)
        const a = dsig(); S.hor[0].dv[1].ent = '06:00'; out.assinatura = dsig() === a; S.hor[0].dv[1].ent = '08:00';
        // derivação
        const E = (e, x, y, s) => ({ ent: e, p1: x, p2: y, sai: s }), V = E('', '', '', ''), C = E('08:00', '12:00', '13:00', '17:24');
        const d = rows => { const h = J(S.hor[0]); h.semPausa = false; h.dv = rows; dvSync(h); return [h.semPausa, h.ent, h.p1, h.p2, h.sai, JSON.stringify(h.ov)]; };
        out.derivacao = {
          iguais: d([C, C, C, C, C, V, V]),
          sextaDiferente: d([C, C, C, C, E('08:00', '12:00', '13:00', '16:00'), V, V]),
          soEntrada1Saida1: d([0, 1, 2, 3, 4].map(() => E('07:00', '13:00', '', '')).concat([V, V])),
          saidaNaSaida2: d([0, 1, 2, 3, 4].map(() => E('08:00', '', '', '17:24')).concat([V, V])),
          diaVazio: d([C, V, C, C, C, V, V]),
          segundaDeFolga: (() => { const h = J(S.hor[0]); h.dias = ['F', 'T', 'T', 'T', 'T', 'T', 'F']; h.dv = [E('06:00', '10:00', '11:00', '15:00'), C, C, C, C, C, V]; dvSync(h); return [h.ent, JSON.stringify(h.ov)]; })(),
        };
        return out;
      });
      eq(r.antigo, [['08:00 12:00 13:00 17:24', '08:00 12:00 13:00 17:24', '08:00 12:00 13:00 17:24', '08:00 12:00 13:00 17:24', '08:00 12:00 13:00 16:00', '   ', '   '], 0], 'estado antigo: grade dos dias de Trabalho');
      eq(r.semPausaAntigo, { ent: '07:00', p1: '13:00', p2: '', sai: '' }, 'sem pausa antigo: saída na Saída 1');
      eq([r.invalida, r.assinatura], [1, true], 'grade inválida refeita; assinatura sem a grade');
      eq(r.derivacao, {
        iguais: [false, '08:00', '12:00', '13:00', '17:24', '{}'],
        sextaDiferente: [false, '08:00', '12:00', '13:00', '17:24', '{"4":{"ent":"08:00","p1":"12:00","p2":"13:00","sai":"16:00"}}'],
        soEntrada1Saida1: [true, '07:00', '', '', '13:00', '{}'],
        saidaNaSaida2: [false, '08:00', '', '', '17:24', '{}'],
        diaVazio: [false, '08:00', '12:00', '13:00', '17:24', '{"1":{"ent":"","p1":"","p2":"","sai":""}}'],
        segundaDeFolga: ['08:00', '{}'],
      }, 'derivação da grade');
    },
  },
  {
    name: 'grade: cada dia é digitado; copiar, folga e trabalho pela coluna Ações (no celular, pelo seletor e "copiar para todos"); limpar pede confirmação; modelo pronto; dias incompletos citados',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 1, ent: '', p1: '', p2: '', sai: '' }); s.act = 0;
      const { p, errs } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      const ce = (d, k) => `#wc0 input.ce[data-d="${d}"][data-k=${k}]`;
      const tot = () => p.locator('#tt0').innerText();
      await p.evaluate(() => show(1)); await quieto(p);
      // grade vazia: o "Próximo passo" cita os dias que faltam
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.locator('#wm0').innerText(), 'Preencha as 4 colunas de Segunda-feira, Terça-feira, Quarta-feira, Quinta-feira e Sexta-feira. Se o horário não tem pausa, deixe Entrada 2 e Saída 2 em branco em todos os dias.', 'dias que faltam');
      // segunda digitada: a terça continua vazia (não pega o horário da segunda)
      for (const [k, v] of [['ent', '08:00'], ['p1', '12:00'], ['p2', '13:00'], ['sai', '17:24']]) await fillB(p, ce(0, k), v);
      eq([await p.inputValue(ce(1, 'ent')), await tot()], ['', '08:24'], 'terça vazia; total só da segunda');
      // copiar: no computador, a seta da coluna Ações copia para os dias abaixo; no celular, "copiar para todos"
      await tap(vp == 'mobile' ? '[data-a=cpd][data-i="0"][data-d="0"]' : '[data-a=cpb][data-i="0"][data-d="0"]');
      eq([await p.inputValue(ce(4, 'sai')), await tot()], ['17:24', '42:00'], 'copiado para os outros dias de Trabalho');
      // quarta como folga e de volta a trabalho: os horários digitados voltam
      if (vp == 'mobile') await setSel(p, 'select[data-k=dia][data-d="2"]', 'F'); else await tap('[data-a=fol][data-i="0"][data-d="2"]');
      await p.waitForTimeout(100);
      eq([await tot(), await p.evaluate(() => [S.hor[0].dias[2], S.hor[0].dv[2].ent])], ['33:36', ['F', '08:00']], 'quarta de folga');
      if (vp == 'mobile') await setSel(p, 'select[data-k=dia][data-d="2"]', 'T'); else await tap('[data-a=trb][data-i="0"][data-d="2"]');
      await p.waitForTimeout(100);
      eq([await tot(), await p.inputValue(ce(2, 'ent'))], ['42:00', '08:00'], 'quarta de volta, com os horários');
      // limpar a grade: pede confirmação; cancelar mantém, confirmar apaga
      await tap('[data-a=clr][data-i="0"]');
      eq(await p.locator('.fimw.on p').innerText(), 'Limpar todos os horários digitados na grade?', 'pergunta');
      await tap('[data-cf="0"]');
      eq(await tot(), '42:00', 'cancelar mantém');
      await tap('[data-a=clr][data-i="0"]'); await tap('[data-cf="1"]');
      eq([await tot(), await p.inputValue(ce(0, 'ent')), await p.evaluate(() => S.hor[0].dv.every(d => !d.ent && !d.p1 && !d.p2 && !d.sai))], ['00:00', '', true], 'grade limpa');
      // modelo pronto: preenche os dias de Trabalho
      await setSel(p, 'select[data-k=mod]', '0'); await p.waitForTimeout(150);
      eq([await tot(), await p.inputValue(ce(3, 'p2')), await p.evaluate(() => S.hor[0].dias.join(''))], ['42:00', '13:00', 'TTTTTFF'], 'modelo Comercial');
      await tap('[data-a=wn][data-i="0"]');
      eq(await p.evaluate(() => S.hor[0].pg), 2, 'grade completa: avança');
      eq(errs, [], 'sem erro no navegador');
    },
  },
];
