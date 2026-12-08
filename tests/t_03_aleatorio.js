// Cliques e digitação aleatórios com semente fixa (reproduzível). Nenhum erro de JS pode aparecer.
// Cada passo escolhe um elemento visível e age sobre ele dentro da própria página (rápido).
const { base } = require('./lib');
const STEPS = +(process.env.MONKEY_STEPS || 400);

async function monkey(open, seed, steps, state) {
  const { p, errs } = await open({ state });
  const log = await p.evaluate(async ([seed, steps]) => {
    window.print = () => {};
    let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(r() * a.length)];
    const V = { time: ['08:00', '12:00', '13:00', '17:24', '22:00', '02:00', '', '00:00', '23:59', '0800', '8', '25:99'], number: ['5', '0', '-3', '999', '', '50'], date: ['16/12/2026', '20/12/2027', '01/01/2026', '', '16122026', '16/12/26', '31/02/2027', '2026-12-16', '16/13/2026', 'dez'], text: ['Maria', '0123', '123', '', '=1+1', 'José "Zé"; Silva', 'a'.repeat(80), '08:00', '1300'], search: ['ma', '', 'zz'], textarea: ['0123;Maria\n456;José', 'Souza;Carlos', 'Maria da Silva;', ''] };
    const log = [], err = []; addEventListener('error', e => err.push(e.message));
    // o download real é substituído para não abrir janelas; o conteúdo continua sendo gerado
    const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) return; return oc.call(this); };
    for (let k = 0; k < steps && !err.length; k++) {
      const els = [...document.querySelectorAll('button,a[data-g],select,input,textarea,.cs-o,summary,label.dz')]
        .filter(e => e.offsetParent !== null && !e.disabled && e.type !== 'file' && !(e.tagName === 'A' && e.getAttribute('href')));
      if (!els.length) break;
      const e = pick(els);
      if (e.tagName === 'SELECT') { e.value = pick([...e.options].map(o => o.value)); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); log.push('select ' + (e.dataset.k || '') + '=' + e.value); }
      else if ((e.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(e.type)) || e.tagName === 'TEXTAREA') {
        const v = pick(V[e.tagName === 'TEXTAREA' ? 'textarea' : (e.dataset.tm === 'd' ? 'date' : e.dataset.tm != null || e.classList.contains('ce') ? 'time' : e.type)] || V.text);
        e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.blur();
        if (r() < .15) e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        log.push((e.dataset.k || e.id || e.type) + '=' + v);
      } else { e.click(); log.push('click ' + (e.dataset.a || e.dataset.g || e.dataset.n || e.textContent.trim().slice(0, 18))); }
      await new Promise(res => setTimeout(res, 0));
    }
    return { log, err };
  }, [seed, steps]);
  if (errs.length || log.err.length) throw new Error(`semente ${seed}: ${[...errs, ...log.err].join(' | ')}\n      últimas ações: ${log.log.slice(-10).join(', ')}`);
  const ok = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('e52b') || '{}'); return !!s } catch (e) { return false } });
  if (!ok) throw new Error('estado salvo ficou inválido');
}

module.exports = [11, 42, 2026].flatMap(seed => [
  { name: `cliques aleatórios, semente ${seed}, começando do zero`, fn: ({ open }) => monkey(open, seed, STEPS, null) },
  { name: `cliques aleatórios, semente ${seed}, começando do Conferir`, fn: ({ open }) => monkey(open, seed * 7, STEPS, base()) },
]);
