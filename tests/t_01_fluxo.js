// Fluxo completo pela interface, do início ao download do .xlsx e do .csv, com conferência do conteúdo.
const { setSel, fillB, download, readXlsx, readCsv, assert, eq } = require('./lib');

const row = (sheet, first) => sheet.find(r => r[0] === first);
const rowsWith = (sheet, v) => sheet.filter(r => r.includes(v));

async function preencherEmpresa(p) {
  await p.click('#go1'); await p.click('#go2');
  await fillB(p, 'input[data-l=e][data-k=empresa]', 'Ação & Cia Ltda');
  await fillB(p, 'input[data-l=e][data-k=resp]', 'Ana Lúcia');
  await fillB(p, 'input[data-l=e][data-k=inicio]', '16/12/2026');
  await setSel(p, 'select[data-k=sis]', 'rhid');
  await setSel(p, 'select[data-k=bh]', 'Não');
  await p.click('[data-n="0"]');
}
async function addFunc(p, i, mat, nome) {
  await fillB(p, '#fm' + i, mat); await fillB(p, '#fn' + i, nome);
  await p.click(`[data-a=addfn][data-i="${i}"]`);
}
async function criarHorario(p, i, modelo, funcs) {
  await setSel(p, `select[data-l=m][data-i="${i}"]`, String(modelo));
  await p.click(`[data-a=wn][data-i="${i}"]`);
  await p.click(`[data-a=wn][data-i="${i}"]`);
  for (const [m, n] of funcs) await addFunc(p, i, m, n);
  await p.click(`[data-a=wf][data-i="${i}"]`);
}

module.exports = [
  {
    name: 'fluxo completo: 2 horários (comercial e noturno), xlsx e csv conferidos',
    fn: async ({ open }) => {
      const { p } = await open();
      await preencherEmpresa(p);
      await criarHorario(p, 0, 0, [['0123', 'Maria Conceição'], ['0456', 'João Ávila']]);
      await p.click('#ah');
      await criarHorario(p, 1, 3, [['0789', 'Zé "Tuca"; Leão']]);
      await p.click('[data-n="1"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      assert(x, 'xlsx não foi baixado');
      eq(x.name, 'Escala5x2_Acao_Cia_Ltda.xlsx', 'nome do xlsx');
      const X = readXlsx(x.file);
      eq(X.sheets, ['Cliente', 'Horários criados', 'Funcionários'], 'abas');
      const cl = X.data['Cliente'];
      eq(row(cl, 'Empresa')[2], 'Ação & Cia Ltda', 'empresa com acento');
      eq(row(cl, 'Responsável')[2], 'Ana Lúcia', 'responsável');
      eq(row(cl, 'Início da nova escala 5x2')[2], '16/12/2026', 'data de início');
      eq(row(cl, 'Sistema de ponto')[2], 'RHiD', 'sistema');
      eq(row(cl, 'Total de funcionários')[2], '3', 'total funcionários');
      const hq = X.data['Horários criados'];
      // o noturno (22:00–02:00 / 03:00–07:24) tem 360 minutos entre 22h e 5h: com a hora noturna reduzida, 09:15 por dia e 46:15 por semana
      eq(rowsWith(hq, 'Carga semanal').map(r => r[5]), ['42:00', '46:15'], 'carga semanal dos 2 horários');
      const seg = hq.filter(r => r[0] === 'Segunda-feira');
      eq(seg[0].slice(0, 6), ['Segunda-feira', '08:00', '12:00', '13:00', '17:24', '08:24'], 'segunda do comercial');
      eq(seg[1].slice(0, 6), ['Segunda-feira', '22:00', '02:00', '03:00', '07:24', '09:15'], 'segunda do noturno (vira a meia-noite, com hora noturna reduzida)');
      eq(hq.filter(r => r[0] === 'Sábado').map(r => r[1]), ['Folga', 'Folga'], 'sábado folga');
      eq(rowsWith(hq, 'Fechamento').map(r => r[3]), ['03:00', '12:00'], 'fechamento diurno/noturno');
      const fn = X.data['Funcionários'];
      const hdr = fn.findIndex(r => r[0] === 'Matrícula');
      eq(fn[hdr], ['Matrícula', 'Nome', 'Horário', 'A partir de', 'Jornada', 'Folga / Extra', 'Config. do horário', 'Fechamento', 'No sistema ✔'], 'colunas Funcionários');
      eq(fn.slice(hdr + 1).map(r => [r[0], r[1], r[2], r[3]]), [['0456', 'João Ávila', 'Horário 1', '16/12/2026'], ['0123', 'Maria Conceição', 'Horário 1', '16/12/2026'], ['0789', 'Zé "Tuca"; Leão', 'Horário 2', '16/12/2026']], 'funcionários (matrícula com zero à esquerda, acentos, aspas)');

      const c = await download(p, () => p.click('#fim [data-a=csv]'));
      assert(c, 'csv não foi baixado');
      eq(c.name, 'Escala5x2_Acao_Cia_Ltda_importacao.csv', 'nome do csv');
      const C = readCsv(c.file);
      assert(C.bom, 'csv sem BOM UTF-8');
      assert(C.text.includes('\r\n'), 'csv sem CRLF');
      eq(C.rows[0].slice(0, 9), ['Matricula', 'Nome', 'Horario', 'Descricao', 'Inicio', 'Entrada1', 'Saida1', 'Entrada2', 'Saida2'], 'cabeçalho csv');
      eq(C.rows.length, 4, 'linhas do csv (cabeçalho + 3)');
      const z = C.rows.find(r => r[0] === '0789');
      eq(z.slice(0, 9), ['0789', 'Zé "Tuca"; Leão', '2', 'Turno 3', '16/12/2026', '22:00', '02:00', '03:00', '07:24'], 'linha csv com ; e aspas');
      eq(z.slice(17, 24), ['Trabalho', 'Trabalho', 'Trabalho', 'Trabalho', 'Trabalho', 'Folga', 'Folga'], 'dias no csv');
    },
  },
  {
    name: 'horário sem pausa e com dia diferente (sexta mais curta) no xlsx e csv',
    fn: async ({ open, vp }) => {
      const { p } = await open();
      await preencherEmpresa(p);
      // grade: segunda 07:00–13:00 só com Entrada 1 e Saída 1 (sem pausa), copiada para os outros dias; sexta até 12:00
      await fillB(p, 'input.ce[data-d="0"][data-k=ent]', '07:00');
      await fillB(p, 'input.ce[data-d="0"][data-k=p1]', '13:00');
      await p.click(vp == 'mobile' ? '[data-a=cpd][data-i="0"][data-d="0"]' : '[data-a=cpb][data-i="0"][data-d="0"]');
      await fillB(p, 'input.ce[data-d="4"][data-k=p1]', '12:00');
      await p.click('[data-a=wn][data-i="0"]');
      eq([await p.locator('#wc0 [data-cr=pausa] .cfv').innerText(), await p.locator('#wc0 [data-cr=almoco] .cfv').innerText()], ['Sem pausa', 'Não se aplica: este horário não tem pausa.'], 'passo 2: sem pausa');
      await p.click('[data-a=wn][data-i="0"]');
      await addFunc(p, 0, '77', 'Ana Paula');
      await p.click('[data-a=wf][data-i="0"]');
      await p.click('[data-n="1"]');
      const x = await download(p, () => p.click('[data-a=gen]'));
      const hq = readXlsx(x.file).data['Horários criados'];
      eq(rowsWith(hq, 'Carga semanal')[0][5], '29:00', 'carga semanal 4x6h + 5h');
      eq(row(hq, 'Sexta-feira').slice(0, 6), ['Sexta-feira', '07:00', '12:00', '', '', '05:00'], 'sexta diferente');
      eq(row(hq, 'Config. do horário')[1], 'Sem pausa', 'sem pausa');
      const c = await download(p, () => p.click('#fim [data-a=csv]'));
      const r = readCsv(c.file).rows[1];
      eq(r.slice(5, 10), ['07:00', '13:00', '', '', 'Sem pausa'], 'csv sem pausa');
      eq(r[24], 'Sex 07:00–12:00', 'exceção no csv');
    },
  },
];
