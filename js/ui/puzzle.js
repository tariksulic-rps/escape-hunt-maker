// Draws one puzzle (blocks + the way to answer). Used by the phone, the maker's preview and the test drive.
import { h, fill } from './dom.js';
import { slide } from './motion.js';

export function drawBlocks(blocks, { media } = {}) {
  return blocks.map(b => {
    if (b.t === 'text') return h('p.b-text', b.v);
    if (b.t === 'note') return h('p.b-note', b.v);
    if (b.t === 'big') return h('p.b-big', b.v);
    if (b.t === 'code') return h('pre.b-code', { tabIndex: 0 }, b.v);
    if (b.t === 'table') return h('table.b-table', h('thead', h('tr', b.head.map(x => h('th', x)))), h('tbody', b.rows.map(r => h('tr', r.map(x => h('td', String(x)))))));
    if (b.t === 'morse') return morseLight(b.v);
    if (b.t === 'image') { const f = h('figure.b-img', h('span', 'Picture')); Promise.resolve(media?.(b.id)).then(src => { if (src?.startsWith('data:image/')) fill(f, h('img', { src, alt: 'Picture for this puzzle' })); }); return f; }
    return null;
  });
}

function morseLight(code) {
  let timer = null, unit = 420; const lamp = h('div.lamp', { 'aria-hidden': 'true' }), state = h('span.dim', 'Press play and watch the light.');
  const btn = h('button.btn', { type: 'button', onclick: () => (timer ? stop() : play()) }, 'Play the light');
  const speed = h('button.btn.line', { type: 'button', onclick: () => { unit = unit === 420 ? 240 : 420; speed.textContent = unit === 420 ? 'Speed: slow' : 'Speed: normal'; } }, 'Speed: slow');
  const stop = () => { clearTimeout(timer); timer = null; lamp.classList.remove('on'); btn.textContent = 'Play the light'; };
  const play = () => {
    const seq = []; code.forEach((l, li) => { [...l].forEach((c, i) => { seq.push([1, c === '-' ? 3 : 1, li]); if (i < l.length - 1) seq.push([0, 1, li]); }); seq.push([0, 4, li]); });
    btn.textContent = 'Stop'; let i = 0;
    const step = () => { if (!lamp.isConnected || i >= seq.length) { stop(); state.textContent = 'End of the word. Play it again as often as you like.'; return; } const [on, len, li] = seq[i++]; lamp.classList.toggle('on', !!on); state.textContent = `Letter ${li + 1} of ${code.length}`; timer = setTimeout(step, len * unit); };
    timer = setTimeout(step, 700);
  };
  return h('div.b-morse', lamp, h('div.row', btn, speed), state);
}

// Returns { el, value(), lock(bool), clear() }. onSend gets the guess as text.
export function answerBox(input, onSend, { used = [], send = 'Check' } = {}) {
  const mode = input.mode, btn = h('button.btn.wide', { type: 'submit' }, send); let value = () => '', body, clear = () => {};
  if (mode === 'text') {
    const f = h('input.answer', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, inputMode: input.number ? 'decimal' : 'text', maxLength: 80, 'aria-label': input.label || 'Your answer' });
    body = h('label.field', h('span', input.label || 'Your answer'), h('span.unitbox', f, input.unit && h('b', input.unit))); value = () => f.value; clear = () => { f.value = ''; };
    if (input.number) f.setAttribute('inputmode', 'text');            // phones: the number pad has no minus sign
  }
  if (mode === 'quiz') {
    const sel = Array(input.items.length).fill('');
    const paint = () => { btn.disabled = sel.some(x => !x); btn.textContent = btn.disabled ? `${sel.filter(Boolean).length} of ${sel.length} answered` : 'Try the lock'; };
    body = h('div.quiz', input.items.map((it, i) => h('fieldset', h('legend', it.q), it.options.map(o => h('label.opt', h('input', { type: 'radio', name: `q${i}`, onchange: () => { sel[i] = o.key; paint(); } }), h('span', o.text))))));
    value = () => sel.join(''); paint();
  }
  if (mode === 'order') {
    let picked = []; const box = h('div.order');
    const paint = () => {
      fill(box, h('ol.slots', input.items.map((_, i) => { const it = picked[i]; return h('li', { class: it ? 'full' : '' }, it ? h('button', { type: 'button', 'data-k': it.key, onclick: () => slide(box, () => { picked.splice(i, 1); paint(); }) }, it.text, h('i', 'remove')) : ''); })),
        h('div.pool', input.items.filter(x => !picked.includes(x)).map(it => h('button.opt', { type: 'button', 'data-k': it.key, onclick: () => slide(box, () => { picked.push(it); paint(); }) }, it.text))));
      btn.disabled = picked.length < input.items.length; btn.textContent = btn.disabled ? 'Tap them in the right order' : 'Check the order';
    };
    body = box; value = () => picked.map(x => x.key).join(''); clear = () => { picked = []; paint(); }; paint();
  }
  if (mode === 'match') {
    const sel = input.left.map(() => null); let cur = 0; const box = h('div.match');
    const paint = () => {
      fill(box, h('div.left', input.left.map((l, i) => h('button', { type: 'button', class: `${i === cur ? 'cur' : ''} ${sel[i] ? 'full' : ''}`, 'aria-pressed': String(i === cur), onclick: () => { cur = i; paint(); } }, h('b', l), h('span', sel[i]?.text || (i === cur ? 'Choose below' : 'Empty'))))),
        h('div.pool', input.right.filter(r => !sel.includes(r)).map(r => h('button.opt', { type: 'button', onclick: () => { sel[cur] = r; const n = sel.findIndex(x => !x); cur = n < 0 ? cur : n; paint(); } }, r.text))));
      btn.disabled = sel.some(x => !x); btn.textContent = btn.disabled ? 'Match every pair' : 'Check the pairs';
    };
    body = box; value = () => sel.map(x => x?.key || '').join(''); clear = () => { sel.fill(null); cur = 0; paint(); }; paint();
  }
  if (mode === 'grid') {
    body = h('div.gridwords', input.words.map(w => h('button', { type: 'button', class: used.includes(w) ? 'used' : '', onclick: () => onSend(w) }, w))); btn.hidden = true;
  }
  const el = h('form.ask', { onsubmit: e => { e.preventDefault(); const v = value(); if (String(v).trim()) onSend(v); } }, body, btn);
  return { el, value, clear, lock(on, text) { el.classList.toggle('busy', on); el.querySelectorAll('.gridwords button').forEach(b => { b.disabled = on; }); if (on) { btn.dataset.was ??= btn.textContent; btn.disabled = true; if (text) btn.textContent = text; } else if (btn.dataset.was) { btn.textContent = btn.dataset.was; delete btn.dataset.was; btn.disabled = false; } } };
}
