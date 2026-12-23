// Draws one puzzle (blocks + the way to answer). Used by the phone, the maker's preview and the test drive.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import { slide } from './motion.js';
import { t } from '../core/lang.js';
import { shrink } from './image.js';

export function drawBlocks(blocks, { media } = {}) {
  return blocks.map(b => {
    if (b.t === 'text') return h('p.b-text', b.v);
    if (b.t === 'note') return h('p.b-note', b.v);
    if (b.t === 'big') return h('p.b-big', { class: b.soft ? 'soft' : '' }, b.v);
    if (b.t === 'say') return speaker(b);
    if (b.t === 'grid') return letterGrid(b.rows);
    if (b.t === 'words') return h('ul.b-words', b.v.map(w => h('li', { onclick: e => e.currentTarget.classList.toggle('off') }, w)));
    if (b.t === 'code') return h('pre.b-code', { tabIndex: 0 }, b.v);
    if (b.t === 'table') return h('table.b-table', h('thead', h('tr', b.head.map(x => h('th', x)))), h('tbody', b.rows.map(r => h('tr', r.map(x => h('td', String(x)))))));
    if (b.t === 'morse') return morseLight(b.v);
    if (b.t === 'image') { const f = h('figure.b-img', h('span', 'Picture')); Promise.resolve(media?.(b.id)).then(src => { if (src?.startsWith('data:image/')) fill(f, h('img', { src, alt: 'Picture for this puzzle' })); }); return f; }
    return null;
  });
}

function morseLight(code) {
  let timer = null, unit = 420; const lamp = h('div.lamp', { 'aria-hidden': 'true' }), state = h('span.dim', t('Press play and watch the light.'));
  const btn = h('button.btn', { type: 'button', onclick: () => (timer ? stop() : play()) }, t('Play the light'));
  const speed = h('button.btn.line', { type: 'button', onclick: () => { unit = unit === 420 ? 240 : 420; speed.textContent = t(unit === 420 ? 'Speed: slow' : 'Speed: normal'); } }, t('Speed: slow'));
  const stop = () => { clearTimeout(timer); timer = null; lamp.classList.remove('on'); btn.textContent = t('Play the light'); };
  const play = () => {
    const seq = []; code.forEach((l, li) => { [...l].forEach((c, i) => { seq.push([1, c === '-' ? 3 : 1, li]); if (i < l.length - 1) seq.push([0, 1, li]); }); seq.push([0, 4, li]); });
    btn.textContent = t('Stop'); let i = 0;
    const step = () => { if (!lamp.isConnected || i >= seq.length) { stop(); state.textContent = t('End of the word. Play it again as often as you like.'); return; } const [on, len, li] = seq[i++]; lamp.classList.toggle('on', !!on); state.textContent = t('Letter {a} of {b}', { a: li + 1, b: code.length }); timer = setTimeout(step, len * unit); };
    timer = setTimeout(step, 700);
  };
  return h('div.b-morse', lamp, h('div.row', btn, speed), state);
}

// The phone reads a sentence aloud with its own voice. When it has no voice, it shows the sentence with a gap.
function speaker(b) {
  const can = 'speechSynthesis' in globalThis, out = h('p.dim', { hidden: can }, can ? '' : `${t('This phone cannot speak. Read the sentence instead.')} ${b.gap}`);
  const say = rate => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(b.v), all = speechSynthesis.getVoices(), two = b.lang.slice(0, 2), like = two === 'hr' ? ['hr', 'bs', 'sr'] : [two]; u.lang = b.lang; u.rate = rate; u.voice = all.find(v => v.lang === b.lang) || all.find(v => like.includes(v.lang.slice(0, 2))) || null; u.onerror = e => { if (!['canceled', 'interrupted'].includes(e.error)) { out.hidden = false; out.textContent = `${t('This phone cannot speak. Read the sentence instead.')} ${b.gap}`; } }; speechSynthesis.speak(u); } catch { out.hidden = false; } };
  if (can) speechSynthesis.getVoices();
  return h('div.b-say', h('div.row', h('button.btn', { type: 'button', onclick: () => say(.92) }, icon('sound', 22), t('Listen')), h('button.btn.line', { type: 'button', onclick: () => say(.6) }, t('Slower'))), out);
}
// Word search: drag or tap to mark letters. The marks are only for the student, nothing is checked.
function letterGrid(rows) {
  let on = null; const cell = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.b-grid span'), mark = e => { const c = cell(e); if (c && on !== null) c.classList.toggle('on', on); };
  return h('div.b-grid', { style: { '--n': rows[0].length }, onpointerdown: e => { const c = cell(e); if (c) { on = !c.classList.contains('on'); mark(e); } }, onpointermove: mark, onpointerup: () => { on = null; }, onpointercancel: () => { on = null; }, onpointerleave: () => { on = null; } }, rows.flatMap(r => [...r]).map(ch => h('span', ch)));
}

// Returns { el, value(), lock(bool), clear() }. onSend gets the guess as text.
export function answerBox(input, onSend, { used = [], send = t('Check'), media, sendPhoto } = {}) {
  const mode = input.mode, btn = h('button.btn.wide', { type: 'submit' }, send); let value = () => '', body, clear = () => {};
  if (mode === 'text') {
    const f = h('input.answer', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, inputMode: input.number ? 'decimal' : 'text', maxLength: 80, 'aria-label': input.label || t('Your answer') });
    body = h('label.field', h('span', input.label || t('Your answer')), h('span.unitbox', f, input.unit && h('b', input.unit))); value = () => f.value; clear = () => { f.value = ''; };
    if (input.number) f.setAttribute('inputmode', 'text');            // phones: the number pad has no minus sign
  }
  if (mode === 'quiz') {
    const sel = Array(input.items.length).fill('');
    const paint = () => { btn.disabled = sel.some(x => !x); btn.textContent = btn.disabled ? t('{a} of {b} answered', { a: sel.filter(Boolean).length, b: sel.length }) : t('Try the lock'); };
    body = h('div.quiz', input.items.map((it, i) => h('fieldset', h('legend', it.q), it.options.map(o => h('label.opt', h('input', { type: 'radio', name: `q${i}`, onchange: () => { sel[i] = o.key; paint(); } }), h('span', o.text))))));
    value = () => sel.join(''); paint();
  }
  if (mode === 'order') {
    let picked = []; const box = h('div.order');
    const paint = () => {
      fill(box, h('ol.slots', input.items.map((_, i) => { const it = picked[i]; return h('li', { class: it ? 'full' : '' }, it ? h('button', { type: 'button', 'data-k': it.key, onclick: () => slide(box, () => { picked.splice(i, 1); paint(); }) }, it.text, h('i', t('remove'))) : ''); })),
        h('div.pool', input.items.filter(x => !picked.includes(x)).map(it => h('button.opt', { type: 'button', 'data-k': it.key, onclick: () => slide(box, () => { picked.push(it); paint(); }) }, it.text))));
      btn.disabled = picked.length < input.items.length; btn.textContent = t(btn.disabled ? 'Tap them in the right order' : 'Check the order');
    };
    body = box; value = () => picked.map(x => x.key).join(''); clear = () => { picked = []; paint(); }; paint();
  }
  if (mode === 'match') {
    const sel = input.left.map(() => null); let cur = 0; const box = h('div.match');
    const paint = () => {
      fill(box, h('div.left', input.left.map((l, i) => h('button', { type: 'button', class: `${i === cur ? 'cur' : ''} ${sel[i] ? 'full' : ''}`, 'aria-pressed': String(i === cur), onclick: () => { cur = i; paint(); } }, h('b', l), h('span', sel[i]?.text || t(i === cur ? 'Choose below' : 'Empty'))))),
        h('div.pool', input.right.filter(r => !sel.includes(r)).map(r => h('button.opt', { type: 'button', onclick: () => { sel[cur] = r; const n = sel.findIndex(x => !x); cur = n < 0 ? cur : n; paint(); } }, r.text))));
      btn.disabled = sel.some(x => !x); btn.textContent = t(btn.disabled ? 'Match every pair' : 'Check the pairs');
    };
    body = box; value = () => sel.map(x => x?.key || '').join(''); clear = () => { sel.fill(null); cur = 0; paint(); }; paint();
  }
  if (mode === 'tiles') {
    const now = input.tiles.slice(); let pick = -1, src = ''; const box = h('div.tiles', { style: { '--cols': input.cols, '--rows': input.rows } });
    const paint = () => fill(box, now.map((x, i) => h('button', { type: 'button', 'data-k': x.key, class: i === pick ? 'pick' : '', 'aria-label': `${i + 1}`, 'aria-pressed': String(i === pick), style: { 'background-image': src ? `url("${src}")` : 'none', 'background-position': `${input.cols > 1 ? x.i % input.cols / (input.cols - 1) * 100 : 0}% ${input.rows > 1 ? Math.floor(x.i / input.cols) / (input.rows - 1) * 100 : 0}%` }, onclick: () => { if (pick < 0) { pick = i; return paint(); } const a = pick; pick = -1; slide(box, () => { [now[a], now[i]] = [now[i], now[a]]; paint(); }); } })));
    Promise.resolve(media?.(input.image)).then(s => { if (s?.startsWith('data:image/')) { src = s; const im = new Image(); im.onload = () => box.style.setProperty('--ratio', im.width / im.height); im.src = s; paint(); } }); paint(); btn.textContent = t('The picture is ready');
    body = h('div', h('p.dim', t('Tap two pieces to swap them.')), box); value = () => now.map(x => x.key).join('');
  }
  if (mode === 'photo') {
    const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true }), pic = h('img.shot', { alt: '', hidden: true }), note = h('p.msg.good', { hidden: true, role: 'status' }), take = h('button.btn.wide', { type: 'button', onclick: () => file.click() }, icon('cam'), h('span', t('Take a photo'))); let src = '';
    file.onchange = async () => { try { src = await shrink(file.files[0], 900, 230); pic.src = src; pic.hidden = false; btn.hidden = false; btn.disabled = false; btn.textContent = t('Send to the teacher'); note.hidden = true; take.lastChild.textContent = t('Take another photo'); take.classList.add('line'); } catch { note.hidden = false; note.className = 'msg bad'; note.textContent = t('The photo did not open. Try again.'); } file.value = ''; };
    btn.hidden = true; body = h('div.photo', pic, note, take, file, h('p.dim', t('Only your teacher sees the photo.')));
    const el = h('form.ask', { onsubmit: async e => { e.preventDefault(); if (!src || !sendPhoto) return; btn.disabled = true; btn.textContent = t('Sending…'); try { await sendPhoto(src); } catch { btn.disabled = false; btn.textContent = t('Send to the teacher'); note.hidden = false; note.className = 'msg bad'; note.textContent = t('Something went wrong. Try again in a moment.'); } } }, body, btn);
    // state from the teacher: new = waiting, again = please repeat
    return { el, value: () => '', clear() {}, lock() {}, state(p) { if (!p) return; if (!src && p.src?.startsWith('data:image/')) { pic.src = p.src; pic.hidden = false; } btn.hidden = true; note.hidden = false; note.className = `msg ${p.state === 'again' ? 'bad' : 'good'}`; note.textContent = t(p.state === 'again' ? 'Your teacher asks for a new photo.' : 'Sent. Your teacher is looking at it now.'); take.lastChild.textContent = t('Take another photo'); take.classList.toggle('line', p.state !== 'again'); src = ''; } };
  }
  if (mode === 'grid') {
    body = h('div.gridwords', input.words.map(w => h('button', { type: 'button', class: used.includes(w) ? 'used' : '', onclick: () => onSend(w) }, w))); btn.hidden = true;
  }
  const el = h('form.ask', { onsubmit: e => { e.preventDefault(); const v = value(); if (String(v).trim()) onSend(v); } }, body, btn);
  return { el, value, clear, lock(on, text) { el.classList.toggle('busy', on); el.querySelectorAll('.gridwords button').forEach(b => { b.disabled = on; }); if (on) { btn.dataset.was ??= btn.textContent; btn.disabled = true; if (text) btn.textContent = text; } else if (btn.dataset.was) { btn.textContent = btn.dataset.was; delete btn.dataset.was; btn.disabled = false; } } };
}
