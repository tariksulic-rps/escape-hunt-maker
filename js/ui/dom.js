// Tiny helper to build pages: h('button.big', { onclick }, 'Text'). Text is always inserted as text, never as HTML.
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props !== null && props !== undefined && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'class') el.className += ' ' + v;
    else if (k in el && k !== 'list' && k !== 'form' && k !== 'type') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); return el;
}
const add = (el, kids) => kids.flat(9).forEach(k => { if (k !== null && k !== undefined && k !== false && k !== '') el.append(k.nodeType ? k : document.createTextNode(k)); });
export const fill = (el, ...kids) => { el.replaceChildren(); add(el, kids); return el; };
export const $ = (s, r = document) => r.querySelector(s);

let toastBox;
export function toast(text, kind = '', action) {      // action = ['Undo', function]
  if (!toastBox?.isConnected) document.body.append(toastBox = h('div.toasts', { role: 'status', 'aria-live': 'polite' }));
  const t = h('div.toast', { class: kind }, text, action && h('button', { type: 'button', onclick: () => { t.remove(); action[1](); } }, action[0])); toastBox.append(t); setTimeout(() => t.remove(), action || kind === 'bad' ? 7000 : 3200);
}
// Our own dialog (browser pop-ups are blocked in some places). Resolves with the value of the pressed button.
export function dialog({ title, body, buttons = [['OK', true]], wide }) {
  return new Promise(res => {
    const d = h('dialog.dlg', { class: wide ? 'wide' : '', oncancel: () => done(undefined), onclick: e => { if (e.target === d) done(undefined); } });
    const done = v => { d.close(); d.remove(); res(v); };
    fill(d, h('div.dlg-in', title && h('h2', title), typeof body === 'function' ? body(done) : typeof body === 'string' ? h('p', body) : body,
      buttons.length ? h('div.row.end', buttons.map(([label, v, cls]) => h('button.btn', { class: cls || (v ? '' : 'ghost'), onclick: () => done(v) }, label))) : null));
    document.body.append(d); d.showModal();
  });
}
export const confirmBox = (title, body, yes = 'Yes', danger) => dialog({ title, body, buttons: [['Cancel', false], [yes, true, danger ? 'danger' : '']] });
export async function copy(text, what = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(what); }
  catch { const t = h('textarea', { value: text, style: { position: 'fixed', opacity: 0 } }); document.body.append(t); t.select(); try { document.execCommand('copy'); toast(what); } catch { toast('Copying is blocked here. Select the text and copy it yourself.', 'bad'); } t.remove(); }
}
export function download(name, content, type = 'application/json') {
  const a = h('a', { href: URL.createObjectURL(new Blob([content], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
