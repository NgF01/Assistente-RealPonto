// C6: colar lista e importar .csv/.txt/.xlsx (cabeçalho, ordem de colunas, aspas, colunas extras, separador sobrando).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { base, H, fillB, OUT, assert, eq } = require('./lib');
const wiz3 = () => { const s = base(); s.max = 1; s.hor[0] = H({ fin: false, pg: 3 }); s.act = 0; s.fun = [{ mat: '0123', nome: 'Maria Conceição', h: '1' }]; return s; };
const funs = p => p.evaluate(() => S.fun.slice(1).map(f => [f.mat, f.nome]));

module.exports = [
  {
    name: 'C6: colar lista com casos difíceis',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      await p.click('.pst summary');
      await fillB(p, '#pl0', ['Matrícula;Nome', 'Ana Souza;', '0200;João Souza;Compras;Ativo', 'Souza;Carlos', '0300\tPaula Lima', 'Bruno Alves;0400', ';Sem Matrícula', '123;Duplicada da Maria', '"0500";"Zé ""Tuca""; Leão"', '0600;'].join('\n'));
      await p.click('[data-a=pasteh][data-i="0"]');
      eq(await funs(p), [['', 'Ana Souza'], ['0200', 'João Souza'], ['0300', 'Paula Lima'], ['0400', 'Bruno Alves'], ['', 'Sem Matrícula'], ['0500', 'Zé "Tuca"; Leão'], ['0600', '']], 'funcionários');
      const m = await p.locator('#fe0').innerText();
      eq(m, '7 funcionário(s) adicionado(s). 3 sem matrícula ou sem nome: complete os campos em vermelho. Ignorados por matrícula repetida: 123. Linhas ignoradas (matrícula não identificada): Souza;Carlos. As colunas além de matrícula e nome foram ignoradas.', 'mensagem');
    },
  },
  {
    name: 'C6: importar .csv com cabeçalho em outra ordem, aspas e vírgula no nome',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      const f = path.join(OUT, 'lista.csv');
      fs.writeFileSync(f, '﻿Setor,Nome completo,Matrícula\r\nVendas,"Silva, Maria",0700\r\nRH,"José ""Zé"" Lima",0800\r\n');
      await p.click('.pst summary');
      await p.setInputFiles('#fi0', f);
      await p.waitForFunction(() => S.fun.length > 1);
      eq(await funs(p), [['0700', 'Silva, Maria'], ['0800', 'José "Zé" Lima']], 'funcionários');
      eq(await p.locator('#fe0').innerText(), '2 funcionário(s) adicionado(s). As colunas além de matrícula e nome foram ignoradas.', 'mensagem');
    },
  },
  {
    name: 'C6: importar .xlsx (cabeçalho, matrícula numérica, 3 colunas)',
    fn: async ({ open }) => {
      const { p } = await open({ state: wiz3() });
      const f = path.join(OUT, 'lista.xlsx');
      execFileSync('python3', ['-I', '-c', `import openpyxl,sys
wb=openpyxl.Workbook();ws=wb.active
for r in [["Nome","Matrícula","Cargo"],["Lúcia Ávila",900,"Caixa"],["Otávio Leão","A-12","Gerente"],["Sem Nome",1000,None]]: ws.append(r)
ws["A4"]=None
wb.save(sys.argv[1])`, f]);
      await p.click('.pst summary');
      await p.setInputFiles('#fi0', f);
      await p.waitForFunction(() => S.fun.length > 1);
      eq(await funs(p), [['900', 'Lúcia Ávila'], ['A-12', 'Otávio Leão'], ['1000', '']], 'funcionários');
      assert((await p.locator('#fe0').innerText()).startsWith('3 funcionário(s) adicionado(s). 1 sem matrícula ou sem nome'), 'mensagem');
    },
  },
];
