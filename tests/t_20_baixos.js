// Itens baixos: B1 (quantidade de horários), B3 (xlsx com caracteres de controle e altura de linha), 25c (onde o preenchimento fica salvo).
const { base, H, setSel, download, readXlsx, assert, eq } = require('./lib');

module.exports = [
  {
    name: 'B1: seletor mostra a quantidade real (11); reduzir bloqueado explica o motivo',
    fn: async ({ open }) => {
      const s = base(); s.max = 1; for (let k = 2; k <= 11; k++) s.hor.push(H({ id: String(k) }));
      const { p } = await open({ state: s });
      eq(await p.evaluate(() => document.querySelector('select[data-k=qtd]').value), '11', 'mostra 11');
      const s2 = base(); s2.max = 1; s2.hor.push(H({ id: '2', apelido: 'Turno' }), Object.assign(H({ id: '3' }), { ent: '', p1: '', p2: '', sai: '', fin: false }));
      s2.fun.push({ mat: '9', nome: 'Zeca', h: '2' });
      const o = await open({ state: s2 });
      await setSel(o.p, 'select[data-k=qtd]', '1');
      eq(await o.p.evaluate(() => [S.hor.length, document.querySelector('select[data-k=qtd]').value]), [2, '2'], 'removeu só o vazio');
      eq(await o.p.locator('#qmsg').innerText(), 'Não foi possível reduzir para 1: o Horário 2 (Turno) já tem a grade preenchida e 1 funcionário(s). Para tirá-lo, use “Remover” nesse horário.', 'mensagem');
      await o.p.evaluate(() => rs(1));
      eq(await o.p.locator('#qmsg').count(), 0, 'mensagem some no próximo redesenho');
    },
  },
];
module.exports.push({
  name: 'B3: xlsx com caracteres de controle e surrogate sozinho continua XML válido; altura de linha até 409',
  fn: async ({ open }) => {
    const { execFileSync } = require('child_process');
    const s = base(); s.emp.bh = 'Sim'; s.emp.bhok = true; s.emp.ac = 'Sim'; s.emp.obs = Array.from({ length: 120 }, (_, k) => 'linha ' + k).join('\n');
    s.fun = [{ mat: '1', nome: 'Ana\u000BLúcia\u0001', h: '1' }, { mat: '2', nome: 'Bruno \uD83D Silva', h: '1' }, { mat: '3', nome: 'Cida 😀', h: '1' }];
    const { p } = await open({ state: s });
    await p.evaluate(() => show(2));
    const x = await download(p, () => p.evaluate(() => gen()));
    assert(x, 'xlsx não foi baixado');
    const chk = JSON.parse(execFileSync('python3', ['-I', '-c', `
import zipfile,sys,json,re,xml.dom.minidom as M
z=zipfile.ZipFile(sys.argv[1]);bad=[];hts=[]
for n in z.namelist():
  if n.endswith('.xml'):
    t=z.read(n).decode('utf-8')
    try: M.parseString(t)
    except Exception as e: bad.append(n+': '+str(e))
    hts+= [float(h) for h in re.findall(r' ht="([0-9.]+)"',t)]
print(json.dumps({'bad':bad,'maxht':max(hts) if hts else 0}))`, x.file]).toString());
    eq(chk.bad, [], 'XML inválido');
    assert(chk.maxht <= 409, 'altura de linha acima de 409: ' + chk.maxht);
    const fn = readXlsx(x.file).data['Funcionários'];
    const nomes = fn.filter(r => ['1', '2', '3'].includes(r[0])).map(r => r[1]);
    eq(nomes.sort(), ['AnaLúcia', 'Bruno  Silva', 'Cida 😀'], 'nomes limpos, emoji válido mantido');
  },
});
module.exports.push({
  name: '25c: a etapa Empresa e o tour dizem que o preenchimento fica salvo neste navegador (não "neste aparelho")',
  fn: async ({ open }) => {
    const { p } = await open({ tour: true });
    await p.click('#go1'); await p.click('#go2');
    await p.waitForSelector('.tour .tc b');
    const vistos = [];
    for (let k = 0; k < 6 && await p.locator('.tour').count(); k++) {
      vistos.push(await p.locator('.tour .tc b').innerText() + ': ' + await p.locator('.tour .tc p').innerText());
      await p.click('.tour [data-tr=next]');
    }
    const t = vistos.find(x => x.startsWith('Preencha por aqui'));
    eq(t, 'Preencha por aqui: Responda uma pergunta por vez. O que você digita fica salvo neste navegador.', 'passo do tour (vistos: ' + vistos.length + ')');
    const corpo = await p.evaluate(() => document.body.innerText);
    assert(corpo.includes('o que foi preenchido fica salvo neste navegador. Nada é enviado pela internet.'), 'texto da etapa Empresa');
    eq(await p.evaluate(() => document.documentElement.outerHTML.includes('neste aparelho')), false, 'nenhum "neste aparelho" na página');
  },
});
