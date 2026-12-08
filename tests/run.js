#!/usr/bin/env node
// Executa a suíte completa: sintaxe + todos os tests/t_*.js em desktop (1366x900) e mobile (390x844).
// Uso: node tests/run.js [--html caminho.html] [--only texto]
// Cada teste falha também se houver qualquer pageerror, console.error ou dialog (alert/confirm/prompt).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const L = require('./lib');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
if (opt('--html')) process.env.HTML = path.resolve(opt('--html'));
const only = opt('--only');
const HTML = process.env.HTML || path.join(L.ROOT, 'Escala_5x2_fonte.html');

(async () => {
  let pass = 0, fail = 0; const fails = [];
  console.log('Arquivo testado: ' + path.relative(process.cwd(), HTML) + ` (${(fs.statSync(HTML).size / 1e6).toFixed(2)} MB)`);
  // 1) sintaxe: extrai todos os <script> sem type e roda node --check
  try {
    const s = fs.readFileSync(HTML, 'utf8');
    const js = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
    const f = path.join(L.OUT, 'extracted.js'); fs.writeFileSync(f, js);
    execFileSync('node', ['--check', f], { stdio: 'pipe' });
    console.log('PASS  sintaxe     node --check do script extraído'); pass++;
  } catch (e) { console.log('FAIL  sintaxe     ' + (e.stderr || e.message)); fail++; fails.push('sintaxe'); }

  const files = fs.readdirSync(__dirname).filter(f => /^t_.*\.js$/.test(f)).sort();
  for (const f of files) {
    const tests = require(path.join(__dirname, f));
    for (const t of tests) {
      if (only && !(f + ' ' + t.name).includes(only)) continue;
      for (const vp of (t.vp || ['desktop', 'mobile'])) {
        const t0 = Date.now(); let ctx;
        try {
          const env = { vp, open: async (o = {}) => { const r = await L.open(vp, o); ctx = r.ctx; env.errs = r.errs; return r; } };
          await t.fn(env);
          if (env.errs && env.errs.length && !t.allowErrors) throw new Error('erros no navegador: ' + env.errs.join(' | '));
          console.log(`PASS  ${vp.padEnd(8)}  ${f.replace(/\.js$/, '')} › ${t.name} (${Date.now() - t0} ms)`); pass++;
        } catch (e) {
          console.log(`FAIL  ${vp.padEnd(8)}  ${f.replace(/\.js$/, '')} › ${t.name}\n      ${String(e.message).split('\n').join('\n      ')}`); fail++; fails.push(`${vp} ${f} › ${t.name}`);
        } finally { if (ctx) await ctx.close().catch(() => {}); }
      }
    }
  }
  await L.closeBrowser();
  console.log(`\nResultado: ${pass} passaram, ${fail} falharam` + (fail ? '\nFalhas:\n  - ' + fails.join('\n  - ') : ''));
  process.exit(fail ? 1 : 0);
})();
