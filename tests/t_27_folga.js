// Folga rotativa (pedido do cliente): horários com folgas que mudam de semana para semana.
// Passo 1: pergunta "Folgas deste horário" (Fixas, o padrão, ou Rotativas). Na rotativa, o horário é cadastrado com
// expediente nos dias marcados como Trabalho, o cliente marca as folgas no sistema e o informativo lembra que cada
// colaborador precisa de 2 folgas por semana. A carga semanal usa os 5 dias de Trabalho mais longos ("até" quando os
// dias têm cargas diferentes). Também aparece no Conferir, no xlsx, no CSV (coluna Folgas no fim) e no checklist de envio.
const { base, H, setSel, download, readXlsx, readCsv, assert, eq } = require('./lib');
const path = require('path'), { execFileSync } = require('child_process');

const T7 = ['T', 'T', 'T', 'T', 'T', 'T', 'T'], T6 = ['T', 'T', 'T', 'T', 'T', 'T', 'F'];
const SAB = { 5: { ent: '08:00', p1: '10:00', p2: '10:15', sai: '12:15' } }; // sábado de 04:00
const INFO = 'Folga rotativa: como cadastrar. No sistema de ponto, o horário é cadastrado com expediente em todos os dias marcados como Trabalho na grade.';
const OBRIG = 'É obrigatório que cada colaborador tenha 2 folgas por semana.';
const INFO7 = `${INFO} Toda semana, marque manualmente no sistema as 2 folgas de cada colaborador deste horário. ${OBRIG}`;
const INFO6 = `${INFO} Domingo já está na grade como Folga. Toda semana, marque manualmente no sistema a outra folga de cada colaborador deste horário. ${OBRIG}`;
const INFO5 = `${INFO} Hoje a grade tem 5 dias de Trabalho e não sobra dia para a folga mudar: marque como Trabalho os dias em que o colaborador pode trabalhar. ${OBRIG}`;
const OK42 = w => `Tudo certo com o cadastro deste horário: ${w} por semana, dentro do limite de 42h para a vigência a partir de 16/12/2026.`;

module.exports = [
  {
    name: 'folga rotativa: tabela de cálculo (semana com 5 dos dias de Trabalho), textos e estado salvo',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      const r = await p.evaluate(([T7, T6, SAB]) => {
        // [carga diária, semanal, dias de Trabalho, dias certos para o tipo de folga, folgas por semana marcadas no sistema]
        const t = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o), c = calc(h); return [hm(c.d), wk(c), c.n, dOK(c), h.folga == 'rotativas' ? frN(h) : null]; };
        const tx = o => { const h = Object.assign({}, S.hor[0], { ov: {} }, o); return frP(h) + frS(h); };
        const raw = JSON.parse(JSON.stringify(S));
        const ns = v => { const x = JSON.parse(JSON.stringify(raw)); if (v === undefined) delete x.hor[0].folga; else x.hor[0].folga = v; const n = normS(x); return [n.S.hor[0].folga, n.fx]; };
        // assinatura: a folga fixa (padrão) não muda a de um arquivo gerado antes do campo existir; a rotativa muda
        const a = dsig(); delete S.hor[0].folga; const b = dsig(); S.hor[0].folga = 'rotativas'; const d = dsig(); S.hor[0].folga = 'fixas';
        return {
          calc: {
            fixas5: t({}),
            fixas7: t({ dias: T7 }), // 7 × 08:24
            rot7: t({ folga: 'rotativas', dias: T7 }), // 5 × 08:24
            rot6: t({ folga: 'rotativas', dias: T6 }), // domingo fixo: 1 folga por semana no sistema
            rotExtra: t({ folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'E'] }),
            rot5: t({ folga: 'rotativas' }), // sem dia para a folga mudar
            rot4: t({ folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'F', 'F', 'F'] }), // 4 × 08:24
            sabadoCurto: t({ folga: 'rotativas', dias: T7, ov: SAB }), // os 5 mais longos: 5 × 08:24
            sextaLonga: t({ folga: 'rotativas', dias: T7, ov: { 4: { ent: '08:00', p1: '12:00', p2: '13:00', sai: '18:00' } } }), // 09:00 + 4 × 08:24
            noite: t({ folga: 'rotativas', dias: T7, ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' }), // 5 × 09:15
          },
          textos: { rot7: tx({ folga: 'rotativas', dias: T7 }), rot6: tx({ folga: 'rotativas', dias: T6 }), rotExtra: tx({ folga: 'rotativas', dias: ['T', 'T', 'T', 'T', 'T', 'T', 'E'] }) },
          resumo: [{ folga: 'rotativas', dias: T7 }, { folga: 'rotativas', dias: T6, ov: SAB }, { folga: 'rotativas', dias: T7, ent: '22:00', p1: '02:00', p2: '03:00', sai: '07:24', fech: '12:00' }].map(o => { const e = document.createElement('div'); e.innerHTML = smT(calc(Object.assign({}, S.hor[0], { ov: {} }, o))); return [...e.childNodes].map(n => n.textContent).join('|'); }),
          normS: { ausente: ns(undefined), rotativas: ns('rotativas'), fixas: ns('fixas'), invalida: ns('Rotativa'), numero: ns(3) },
          assinatura: { semCampoIgualFixas: a === b, rotativaMuda: a !== d },
          novo: nh('9').folga,
        };
      }, [T7, T6, SAB]);
      eq(r.calc, {
        fixas5: ['08:24', '42:00', 5, true, null],
        fixas7: ['08:24', '58:48', 7, false, null],
        rot7: ['08:24', '42:00', 7, true, 2],
        rot6: ['08:24', '42:00', 6, true, 1],
        rotExtra: ['08:24', '42:00', 6, true, 1],
        rot5: ['08:24', '42:00', 5, false, 0],
        rot4: ['08:24', '33:36', 4, false, 0],
        sabadoCurto: ['08:24', 'até 42:00', 7, true, 2],
        sextaLonga: ['08:24', 'até 42:36', 7, true, 2],
        noite: ['09:15', '46:15', 7, true, 2],
      }, 'cálculo');
      eq(r.textos, { rot7: 'as 2 folgas', rot6: 'Domingo já está na grade como Folga. a outra folga', rotExtra: 'Domingo já está na grade como Extra. a outra folga' }, 'o que marcar no sistema');
      eq(r.resumo, [
        'Carga diária |08:24| · semanal |42:00| (5 dias de trabalho e 2 folgas rotativas)',
        'Carga diária |08:24| · semanal |até 42:00| (5 dias de trabalho, 1 folga fixa e 1 rotativa)|Folga rotativa com dias de cargas diferentes: o total da semana depende dos dias de folga. A conta usa os 5 dias mais longos.',
        'Carga diária |09:15| · semanal |46:15| (5 dias de trabalho e 2 folgas rotativas)|Inclui a hora noturna reduzida (CLT art. 73): cada 52min30s trabalhado entre 22h e 5h conta como 1h. No relógio, são 42:00 por semana.',
      ], 'resumo da prévia');
      eq(r.normS, { ausente: ['fixas', 0], rotativas: ['rotativas', 0], fixas: ['fixas', 0], invalida: ['fixas', 1], numero: ['fixas', 1] }, 'estado salvo');
      eq(r.assinatura, { semCampoIgualFixas: true, rotativaMuda: true }, 'assinatura dos dados');
      eq(r.novo, 'fixas', 'horário novo começa com folga fixa');
    },
  },
  {
    name: 'folga rotativa: pergunta no passo 2, informativo, botão dos 7 dias, carga de 5 dias, avisos e modelo pronto',
    fn: async ({ open, vp }) => {
      const s = base(); s.max = 1; s.hor[0] = H({ fin: false }); s.act = 0;
      const { p } = await open({ state: s });
      const tap = sel => (vp == 'mobile' ? p.locator(sel).first().tap() : p.locator(sel).first().click());
      const info = () => p.evaluate(() => { const e = document.querySelector('#frb0 .bb'); if (!e) return null; const c = e.cloneNode(true); c.querySelectorAll('button').forEach(b => b.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); });
      const botao = () => p.evaluate(() => { const b = document.querySelector('#frb0 [data-a=rot7]'); return b ? b.textContent : null; });
      const sm = () => p.evaluate(() => [...document.getElementById('sm0').childNodes].map(n => n.textContent).join('|'));
      const avisos = () => p.evaluate(() => [...document.querySelectorAll('#pw0 .sum')].map(e => e.textContent));
      const dica = () => p.evaluate(() => { const e = document.querySelector('#pv0 > .as'); return e ? e.textContent : ''; });
      const st = () => p.evaluate(() => [S.hor[0].folga, S.hor[0].dias.join('')]);
      // a pergunta das folgas fica no passo 2, na linha "Folgas" (aberta com "Mudar"); a grade, os avisos e o modelo, no passo 1
      const passo2 = async () => { await tap('[data-a=wn][data-i="0"]'); await tap('[data-a=cfm][data-k=folga][data-i="0"]'); await p.waitForTimeout(100); };
      const passo1 = async () => { await tap('[data-a=wb][data-i="0"]'); await p.waitForTimeout(100); };
      eq(await sm(), 'Carga diária |08:24| · semanal |42:00| (5 dias de trabalho)', 'resumo com folga fixa');
      // padrão: folga fixa, sem informativo
      await passo2();
      eq(await p.evaluate(() => [document.querySelector('input[data-k=folga][value=fixas]').checked, document.querySelector('input[data-k=folga][value=rotativas]').checked, !!document.getElementById('frb0'), document.querySelector('[data-cr=folga] .cfv').textContent]), [true, false, false, 'Fixas (sábado e domingo)'], 'padrão');
      // rotativa com a grade padrão (5 dias de Trabalho): informativo com o botão; no passo 1, aviso dos dias, e a dica da folga fixa não aparece
      await tap('input[data-k=folga][value=rotativas]'); await p.waitForTimeout(150);
      eq(await st(), ['rotativas', 'TTTTTFF'], 'estado');
      eq([await info(), await botao(), await p.evaluate(() => document.querySelector('[data-cr=folga] .cfv').textContent)], [INFO5, 'Marcar os 7 dias como Trabalho', 'Rotativas: 2 por semana, marcadas no sistema de ponto'], 'informativo com 5 dias de Trabalho');
      await passo1();
      eq(await avisos(), ['Com folga rotativa, a grade precisa de mais de 5 dias de Trabalho (normalmente os 7): as folgas de cada semana são marcadas no sistema. Agora estão 5. Confira.', OK42('42:00')], 'avisos com 5 dias');
      assert(!(await dica()).includes('Confira os dias na grade'), 'a dica da folga fixa não aparece na rotativa');
      // botão: os 7 dias viram Trabalho, o foco vai para o informativo e a semana conta 5 dias
      await passo2();
      await tap('[data-a=rot7]'); await p.waitForTimeout(150);
      eq(await st(), ['rotativas', 'TTTTTTT'], 'os 7 dias como Trabalho');
      eq([await info(), await botao(), await p.evaluate(() => document.activeElement.id)], [INFO7, null, 'frb0'], 'informativo com 7 dias e foco');
      await passo1();
      eq(await sm(), 'Carga diária |08:24| · semanal |42:00| (5 dias de trabalho e 2 folgas rotativas)', 'resumo com 7 dias');
      eq(await avisos(), [OK42('42:00')], 'sem aviso dos dias');
      if (vp == 'desktop') eq(await p.locator('#tt0').innerText(), '42:00', 'total da tabela');
      // domingo como folga fixa pelo seletor do dia: o resumo e o informativo acompanham
      await setSel(p, 'select[data-k=dia][data-d="6"]', 'F'); await p.waitForTimeout(100);
      eq(await sm(), 'Carga diária |08:24| · semanal |42:00| (5 dias de trabalho, 1 folga fixa e 1 rotativa)', 'resumo com o domingo fixo');
      await passo2();
      eq(await info(), INFO6, 'informativo com o domingo fixo');
      await passo1();
      // segunda até 18:00 digitada na grade: os 5 dias mais longos passam do limite, "até" na semana
      const ce = '#c1 input.ce[data-d="0"][data-k=sai]';
      await tap(ce); await p.keyboard.type('1800'); await p.waitForTimeout(80);
      eq(await sm(), 'Carga diária |08:24| · semanal |até 42:36| (5 dias de trabalho, 1 folga fixa e 1 rotativa)|Folga rotativa com dias de cargas diferentes: o total da semana depende dos dias de folga. A conta usa os 5 dias mais longos.', 'resumo com a segunda mais longa');
      eq(await avisos(), ['Atenção: este horário soma até 42:36 por semana, acima do limite de 42h para a vigência a partir de 16/12/2026. Confirme com o seu contador ou jurídico antes de seguir.'], 'aviso de limite com "até"');
      await p.keyboard.press('Tab'); await p.waitForTimeout(600);
      // modelo pronto na folga rotativa: os 7 dias ficam como Trabalho
      await setSel(p, 'select[data-k=mod]', '0'); await p.waitForTimeout(150);
      eq(await st(), ['rotativas', 'TTTTTTT'], 'modelo pronto na rotativa');
      await passo2();
      eq(await info(), INFO7, 'informativo depois do modelo');
      // de volta para Fixas: some o informativo; com 7 dias de Trabalho, volta o aviso da escala 5x2
      await tap('input[data-k=folga][value=fixas]'); await p.waitForTimeout(150);
      eq([await st(), await info()], [['fixas', 'TTTTTTT'], null], 'fixas sem informativo');
      await passo1();
      eq(await sm(), 'Carga diária |08:24| · semanal |58:48| (7 dias de trabalho)', 'resumo com folga fixa e 7 dias');
      eq((await avisos())[0], 'A escala 5x2 prevê 5 dias de trabalho; você marcou 7. Confira.', 'aviso da escala 5x2');
    },
  },
  {
    name: 'folga rotativa: Conferir, xlsx (linha Folgas, cargas e coluna Folga / Extra), csv (coluna Folgas) e checklist de envio',
    fn: async ({ open }) => {
      const s = base();
      s.hor = [H(), H({ id: '2', apelido: 'Loja', folga: 'rotativas', dias: T7 }), H({ id: '3', apelido: 'Caixa', folga: 'rotativas', dias: T6, ov: SAB }), H({ id: '4', apelido: 'Rot5', folga: 'rotativas' })];
      s.fun.push({ mat: '0789', nome: 'Zé Leão', h: '2' }, { mat: '0790', nome: 'Rita Luz', h: '3' }, { mat: '0791', nome: 'Davi Lua', h: '4' });
      const { p } = await open({ state: s });
      const hc = await p.evaluate(() => [...document.querySelectorAll('#c2 .hc')].map(e => [e.querySelector('.hi small').textContent.split(' · ').slice(2, -1).join(' · '), [...e.querySelectorAll('.sum')].map(x => x.textContent)]));
      eq(hc, [
        ['08:24 por dia · 42:00 por semana', [OK42('42:00')]],
        ['08:24 por dia · 42:00 por semana · folga rotativa', [`Folga rotativa: Depois do cadastro, marque toda semana no sistema as 2 folgas de cada colaborador deste horário. ${OBRIG}`, OK42('42:00')]],
        ['08:24 por dia · até 42:00 por semana · folga rotativa', [`Folga rotativa: Domingo já está na grade como Folga. Depois do cadastro, marque toda semana no sistema a outra folga de cada colaborador deste horário. ${OBRIG}`, OK42('até 42:00')]],
        ['08:24 por dia · 42:00 por semana · folga rotativa', ['Folga rotativa com 5 dias de Trabalho na grade: não sobra dia para a folga mudar. Confira.', OK42('42:00')]],
      ], 'Conferir');
      const x = await download(p, () => p.click('[data-a=gen]'));
      assert(x, 'xlsx não foi baixado (os dias só geram aviso)');
      const X = readXlsx(x.file), hq = X.data['Horários criados'], fn = X.data['Funcionários'], cl = X.data['Cliente'];
      const CAD = 'Rotativas. Cadastrar o horário com expediente em todos os dias marcados como Trabalho abaixo';
      eq(hq.filter(r => r[0] === 'Folgas').map(r => r[1]), [
        `${CAD}. Toda semana, o cliente marca manualmente no sistema as 2 folgas de cada colaborador. Obrigatório: 2 folgas por semana.`,
        `${CAD}; Domingo fica como Folga. Toda semana, o cliente marca manualmente no sistema a outra folga de cada colaborador. Obrigatório: 2 folgas por semana. A carga semanal usa os 5 dias mais longos.`,
        `${CAD}. A grade tem 5 dias de Trabalho: não sobra dia para a folga mudar (confirmar com o cliente). Obrigatório: 2 folgas por semana.`,
      ], 'linha Folgas só nos horários com folga rotativa');
      eq(hq.filter(r => r.includes('Carga semanal')).map(r => r[5]), ['42:00', '42:00', 'até 42:00', '42:00'], 'carga semanal');
      eq(hq.filter(r => r.includes('Situação')).map(r => r[5]), ['Dentro do limite', 'Dentro do limite', 'Dentro do limite', 'Dentro do limite'], 'situação');
      eq(hq.filter(r => r[0] === 'Domingo').map(r => r[1]), ['Folga', '08:00', 'Folga', 'Folga'], 'domingo: expediente só no horário 2');
      eq(hq.filter(r => r[0] === 'Sábado').map(r => [r[1], r[5]]), [['Folga', '00:00'], ['08:00', '08:24'], ['08:00', '04:00'], ['Folga', '00:00']], 'sábado');
      eq(fn.filter(r => ['0123', '0789', '0790', '0791'].includes(r[0])).map(r => [r[0], r[5]]), [
        ['0123', 'Sáb: Folga | Dom: Folga'],
        ['0789', 'Rotativa: 2 por semana, marcadas no sistema'],
        ['0790', 'Dom: Folga | Rotativa: 1 por semana, marcada no sistema'],
        ['0791', 'Sáb: Folga | Dom: Folga | Rotativa'],
      ], 'coluna Folga / Extra da aba Funcionários');
      eq(cl.filter(r => ['Administrativo', 'Loja', 'Caixa', 'Rot5'].includes(r[1])).map(r => [r[1], r[5]]), [['Administrativo', '42:00'], ['Loja', '42:00'], ['Caixa', 'até 42:00'], ['Rot5', '42:00']], 'resumo da aba Cliente');
      const cabe = JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'xlsx_texto.py'), x.file], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
      eq(cabe, [], 'todo texto cabe na célula');
      // checklist de envio
      await p.waitForTimeout(100);
      eq(await p.evaluate(() => { const e = document.querySelector('#fim.on .frl .bb'); return e ? e.textContent : null; }), `Folga rotativa (Horário 2 – Loja, Horário 3 – Caixa, Horário 4 – Rot5): depois que os horários estiverem no sistema, marque toda semana, manualmente, as folgas de cada colaborador. ${OBRIG}`, 'lembrete no checklist');
      // csv: coluna Folgas no fim; dias da semana como na grade
      const c = await download(p, () => p.click('#fim [data-a=csv]'));
      const C = readCsv(c.file);
      eq(C.rows[0].slice(-2), ['LimiteDiarioFalta', 'Folgas'], 'coluna Folgas no fim');
      eq(Object.fromEntries(C.rows.slice(1).map(r => [r[0], [r[r.length - 1], r.slice(17, 24).join(',')]])), {
        '0123': ['Fixas', 'Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Folga,Folga'],
        '0456': ['Fixas', 'Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Folga,Folga'],
        '0789': ['Rotativas', 'Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Trabalho'],
        '0790': ['Rotativas', 'Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Folga'],
        '0791': ['Rotativas', 'Trabalho,Trabalho,Trabalho,Trabalho,Trabalho,Folga,Folga'],
      }, 'valores do csv');
    },
  },
  {
    name: 'folga rotativa: sem horário com folga rotativa, o checklist e o Conferir não mostram o lembrete',
    vp: ['desktop'],
    fn: async ({ open }) => {
      const { p } = await open({ state: base() });
      await p.evaluate(() => fim('x.xlsx')); await p.waitForTimeout(100);
      eq(await p.evaluate(() => [!!document.querySelector('#fim .frl'), !!document.querySelector('#c2 .frc'), document.querySelector('#c2 .hi small').textContent.includes('rotativa')]), [false, false, false], 'sem lembrete');
    },
  },
];
