// MOTION. Every animation of the hunt is in this file or in css/motion.css.
// Rules we follow: motion answers something that happened, takes under a second (celebrations may take longer),
// never hides text for long, and stays off when the phone asks for less motion.
import { h } from './dom.js';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- living background: each theme has its own weather ----------
const WEATHER = {
  scan: { n: 34, glyph: () => (Math.random() < .5 ? '0' : '1'), color: 'accent', alpha: [.07, .26], size: [11, 17], vx: [0, 0], vy: [22, 62], swap: true },
  stars: { n: 46, star: true, color: 'text', alpha: [.2, .75], size: [1, 2.3], vx: [0, 0], vy: [0, 0], shoot: true },
  hammer: { n: 30, dot: true, color: 'accent', alpha: [.25, .7], size: [1, 2.6], vx: [-9, 9], vy: [-46, -14], flicker: true },
  hazard: { n: 20, ring: true, color: 'text', alpha: [.1, .24], size: [5, 22], vx: [-5, 5], vy: [-34, -12] },
  ruled: { n: 18, glyph: () => 'abcdefghijklmnoprstuvz&?!'[Math.floor(Math.random() * 25)], color: 'accent', alpha: [.08, .18], size: [16, 34], vx: [-7, 7], vy: [8, 22], spin: true },
  bend: { n: 20, glyph: () => ['+', '?', '!', '=', 'π', '√', '%', 'A', 'B', '7'][Math.floor(Math.random() * 10)], color: 'text', alpha: [.05, .15], size: [16, 38], vx: [6, 20], vy: [-22, -8], spin: true },
  dunes: { n: 40, dash: true, color: 'text', alpha: [.08, .24], size: [1, 2.2], vx: [28, 90], vy: [-4, 4] }
};
export function weather(root, theme) {
  const w = WEATHER[theme.pattern]; if (!w || calm()) return { burst() {}, stop() {} };
  const cv = h('canvas', { 'aria-hidden': 'true' }), holder = h('div.weather', cv), g = cv.getContext('2d'); root.prepend(holder); root.classList.add('alive');
  let W = 0, H = 0, bits = [], extra = [], last = 0, on = true, shot = null; const c = theme.colors, font = getComputedStyle(root).fontFamily;
  const make = any => ({ x: rnd(0, W), y: any ? rnd(0, H) : w.vy[1] > 0 ? -20 : H + 20, s: rnd(...w.size), a: rnd(...w.alpha), vx: rnd(...w.vx), vy: rnd(...w.vy), r: rnd(0, 6), t: rnd(0, 6), g: w.glyph?.() });
  const size = () => { const nw = root.clientWidth, nh = Math.min(root.clientHeight, innerHeight); if (!nw || (nw === W && Math.abs(nh - H) < 90)) return; W = nw; H = nh; const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(d, 0, 0, d, 0, 0); bits = Array.from({ length: Math.round(w.n * Math.min(2.4, Math.max(.7, W * H / 330000))) }, () => make(true)); };
  const draw = (b, alpha) => {
    g.globalAlpha = Math.max(0, alpha);
    if (w.glyph || b.big) { g.save(); g.translate(b.x, b.y); if (w.spin || b.big) g.rotate(b.r); g.font = `700 ${b.s}px ${font}`; g.fillText(b.g || '✦', 0, 0); g.restore(); }
    else if (w.ring) { g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.stroke(); g.beginPath(); g.arc(b.x - b.s * .3, b.y - b.s * .3, b.s * .22, 0, 7); g.stroke(); }
    else if (w.dash) g.fillRect(b.x, b.y, b.s * 12, b.s); else { g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.fill(); }
  };
  const frame = now => {
    if (!on) return; if (!cv.isConnected) { on = false; return; } requestAnimationFrame(frame); if (now - last < 32 || document.hidden) return;      // about 30 pictures a second is enough and saves the battery
    const dt = Math.min(.1, (now - last) / 1000); last = now; size(); if (!W) return; g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = c[w.color]; g.lineWidth = 1.6;
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; if (w.spin) b.r += dt * .25; if (w.swap && Math.random() < .01) b.g = w.glyph(); if (b.y < -40 || b.y > H + 40 || b.x > W + 40 || b.x < -60) { Object.assign(b, make(false)); if (w.dash) { b.x = -40; b.y = rnd(0, H); } } draw(b, b.a * (w.star ? .55 + .45 * Math.sin(b.t * 1.4) : w.flicker ? .6 + .4 * Math.sin(b.t * 7) : 1)); }
    if (w.shoot) { if (!shot && Math.random() < .006) shot = { x: rnd(W * .3, W), y: rnd(0, H * .35), t: 0 }; if (shot) { shot.t += dt; const x = shot.x - shot.t * W * .9, y = shot.y + shot.t * H * .35; g.globalAlpha = Math.max(0, .9 - shot.t); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 46, y - 18); g.stroke(); if (shot.t > .9) shot = null; } }
    g.fillStyle = g.strokeStyle = c.second; extra = extra.filter(b => (b.life -= dt) > 0); for (const b of extra) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.r += dt * 4; draw(b, b.life); }
  };
  requestAnimationFrame(frame);
  return { stop() { on = false; holder.remove(); }, burst(x = W / 2, y = H / 3, n = 26) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), v = rnd(90, 330); extra.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: w.glyph ? rnd(14, 26) : w.ring ? rnd(4, 14) : rnd(3, 7), r: rnd(0, 6), life: rnd(.7, 1.3), g: w.glyph?.() }); } } };
}

// ---------- 3, 2, 1 on every screen when the teacher presses start ----------
export async function countdown(root, word) {
  const n = h('b'), box = h('div.go', { role: 'status' }, n); root.append(box);
  for (const x of ['3', '2', '1', word]) { n.textContent = x; n.className = x === word ? 'word' : ''; if (!calm()) n.animate([{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(.94)', opacity: 1 }], { duration: 800, easing: 'cubic-bezier(.2,.9,.3,1)' }); await wait(x === word ? 750 : 800); if (!box.isConnected) return; }
  if (!calm()) await box.animate([{ clipPath: 'circle(120% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 420, easing: 'ease-in' }).finished.catch(() => {}); box.remove();
}
// ---------- the right QR card: the lock opens and two doors slide apart ----------
const LOCK = '<path class="shackle" d="M20 30V20a12 12 0 0 1 24 0v10" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><rect x="12" y="28" width="40" height="30" rx="6" fill="currentColor"/><circle cx="32" cy="41" r="4.5" fill="var(--second)"/><path d="M32 42v8" stroke="var(--second)" stroke-width="4" stroke-linecap="round"/>';
export function lockIcon() { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'locky'); s.innerHTML = LOCK; return s; }
export async function doors(root) {
  if (calm()) return; const seal = h('div.seal', lockIcon()), box = h('div.doors', { 'aria-hidden': 'true' }, h('i'), h('i'), seal); root.append(box);
  await wait(60); seal.classList.add('open'); await wait(520); box.classList.add('open'); await wait(620); box.remove();
}
// ---------- small ones ----------
export function shake(el) { if (el && !calm()) el.animate([0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' }); }
export function arrive(els) { if (!calm()) [...els].forEach((e, i) => e.animate([{ transform: 'translateX(28px)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 40, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' })); }
export async function fly(from, to) {
  if (calm() || !from || !to) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
  const c = from.cloneNode(true); c.classList.add('flying'); const st = getComputedStyle(from); Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', background: st.backgroundColor, color: st.color, font: st.font, borderRadius: st.borderRadius }); from.closest('.world').append(c); from.style.visibility = 'hidden';
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = b.width / a.width;
  await c.animate([{ transform: 'none' }, { transform: `translate(${dx * .45}px, ${Math.min(dy * .2, 0) - 60}px) scale(${(1 + k) / 2}) rotate(-8deg)`, offset: .45 }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: 640, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.catch(() => {}); c.remove();
}
export function countUp(el, to, show, ms = 1100) { if (calm()) { el.textContent = show(to); return; } const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = show(to * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(f); else el.textContent = show(to); })(t0); }
// change a list and let its items slide to their new places
export function slide(box, change) { const was = new Map([...box.querySelectorAll('[data-k]')].map(e => [e.dataset.k, e.getBoundingClientRect()])); change(); if (calm()) return; box.querySelectorAll('[data-k]').forEach(e => { const a = was.get(e.dataset.k), b = e.getBoundingClientRect(); if (a && (a.top !== b.top || a.left !== b.left)) e.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); }
// swap whole pages softly where the browser can do it
export const swap = f => (document.startViewTransition && !calm() ? document.startViewTransition(f).updateCallbackDone : f());
