// Puts a theme on any element. Everything inside (phone, TV, printed card) then follows the theme's colours and fonts.
export function dress(el, theme) {
  const c = theme.colors, f = theme.fonts;
  for (const [k, v] of Object.entries(c)) el.style.setProperty('--' + k, v);
  el.style.setProperty('--fd', f.display); el.style.setProperty('--fb', f.body); el.style.setProperty('--ds', f.scale);
  el.classList.add('world'); el.dataset.pattern = theme.pattern; return el;
}
// Is text readable on this background? (WCAG contrast, 4.5 is good for normal text)
const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

export function confetti(root, colors, ms = 3500) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; root.append(cv);
  const w = cv.width = root.clientWidth, ht = cv.height = root.clientHeight, g = cv.getContext('2d'), end = performance.now() + ms;
  const bits = Array.from({ length: 140 }, () => ({ x: Math.random() * w, y: -Math.random() * ht, s: 5 + Math.random() * 8, v: 2 + Math.random() * 4, d: Math.random() * 2 - 1, r: Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)] }));
  (function f(t) {
    g.clearRect(0, 0, w, ht);
    for (const p of bits) { p.y += p.v; p.x += p.d; p.r += .08; if (p.y > ht && t < end) { p.y = -10; p.x = Math.random() * w; } g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    if (t < end + 2500 && cv.isConnected) requestAnimationFrame(f); else cv.remove();
  })(performance.now());
}
// short sounds without any files
let ac, quiet = (() => { try { return localStorage.getItem('hunt.quiet') === '1'; } catch { return false; } })();
export const isQuiet = () => quiet; export function setQuiet(v) { quiet = v; try { localStorage.setItem('hunt.quiet', v ? '1' : '0'); } catch { /* only for now */ } }
export function beep(kind) {
  if (quiet) return; try { ac ||= new AudioContext(); const seq = { good: [[523, 0], [659, .09], [784, .18]], bad: [[196, 0], [165, .12]], win: [[523, 0], [659, .12], [784, .24], [1047, .4]], tick: [[880, 0]] }[kind] || [];
    seq.forEach(([f, t]) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.12, ac.currentTime + t); v.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t + .22); o.connect(v).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .25); }); } catch { /* no sound, no problem */ }
}
