// Utilitários compartilhados pela suíte (Playwright + chromium pré-instalado).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

const VP = {
  desktop: { viewport: { width: 1366, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};

// Horário e estado completos e válidos, usados como base nos testes.
const H = (o = {}) => Object.assign({ fin: true, pg: 1, id: '1', apelido: 'Administrativo', ent: '08:00', p1: '12:00', p2: '13:00', sai: '17:24', semPausa: false, almoco: 'Livre', fech: '03:00', tolE: '5', tolF: '5', hx: 'padrao', hx1: '50', hx2: '100', vig: '2026-12-16', dias: ['T', 'T', 'T', 'T', 'T', 'F', 'F'], ov: {} }, o);
const base = () => ({ max: 2, done: 0, vig: '2026-12-16', emp: { empresa: 'Ação & Cia Ltda', resp: 'Ana Lúcia', contato: 'ana@x.com', inicio: '2026-12-16', sis: 'rhid', bh: 'Não' }, hor: [H()], fun: [{ mat: '0123', nome: 'Maria Conceição', h: '1' }, { mat: '0456', nome: 'João Ávila', h: '1' }] });

let browser;
async function getBrowser() { if (!browser) browser = await chromium.launch(); return browser; }
let server, port;
async function closeBrowser() { if (browser) await browser.close(); browser = null; if (server) server.close(); server = null; }
// Servidor local mínimo: em file:// o Chromium headless (contexto anônimo) às vezes perde o localStorage
// ao recarregar, o que tornava o teste de persistência instável. Por http o comportamento é determinístico.
async function urlOf(file) {
  if (!server) {
    const http = require('http');
    server = http.createServer((req, res) => {
      const f = decodeURIComponent(req.url.split('?')[0]);
      fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); res.end(d); });
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r)); port = server.address().port;
  }
  return `http://127.0.0.1:${port}${encodeURI(file)}`;
}

// Abre a página com um estado salvo (objeto, string bruta ou null) e captura erros.
// locale: idioma do navegador (ex.: 'en-US'); sem ele, o padrão do Chromium.
async function open(vp, { state = null, noLS = false, tour = false, html, locale } = {}) {
  const b = await getBrowser();
  const ctx = await b.newContext({ ...VP[vp], acceptDownloads: true, ...(locale ? { locale } : {}) });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console.error: ' + m.text()); });
  p.on('dialog', d => { errs.push('dialog bloqueado: ' + d.type()); d.dismiss(); });
  await p.addInitScript(([s, noLS, tour]) => {
    if (noLS) { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied') } }); return; }
    if (window.name === '__init') return;
    window.name = '__init';
    localStorage.clear();
    if (!tour) localStorage.setItem('e52tour', '1');
    if (s != null) localStorage.setItem('e52b', typeof s === 'string' ? s : JSON.stringify(s));
  }, [state, noLS, tour]);
  await p.goto(await urlOf(html || process.env.HTML || path.join(ROOT, 'Escala_5x2_fonte.html')));
  await p.waitForTimeout(120);
  return { p, ctx, errs };
}

// Altera um <select> nativo (mesmo escondido pelo seletor customizado), como o seletor faz.
async function setSel(p, css, value) {
  await p.evaluate(([css, value]) => {
    const s = document.querySelector(css); if (!s) throw new Error('select não encontrado: ' + css);
    s.value = value; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
  }, [css, value]);
}
// Preenche um campo e dispara a saída do campo (blur), como faz um usuário.
async function fillB(p, css, v) { const l = p.locator(css).first(); await l.fill(v); await l.dispatchEvent('change'); await l.blur(); await p.waitForTimeout(30); }

async function download(p, clickFn) {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 4000 }).catch(() => null), clickFn()]);
  if (!d) return null;
  const f = path.join(OUT, Date.now() + '_' + d.suggestedFilename());
  await d.saveAs(f);
  return { file: f, name: d.suggestedFilename() };
}
const readXlsx = f => JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'xlsx_dump.py'), f]).toString());
const readCsv = f => {
  const raw = fs.readFileSync(f);
  const bom = raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF;
  const rows = JSON.parse(execFileSync('python3', ['-I', '-c', 'import csv,json,sys;print(json.dumps(list(csv.reader(open(sys.argv[1],encoding="utf-8-sig",newline=""),delimiter=";"))))', f]).toString());
  return { bom, rows, text: raw.toString('utf8') };
};

function assert(c, msg) { if (!c) throw new Error(msg); }
function eq(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${msg}\n    esperado: ${B}\n    obtido:   ${A}`); }

module.exports = { urlOf, ROOT, OUT, VP, H, base, open, setSel, fillB, download, readXlsx, readCsv, assert, eq, getBrowser, closeBrowser };
