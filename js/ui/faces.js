// TEAM MASCOTS. Every team chooses one. It lives in the phone's header, runs on the big screen, and reacts:
//   mood(el, 'happy' | 'sad' | 'sleep' | '')   To add a mascot: add one entry (48 x 48 drawing). The order matters, so add new ones at the end.
const NS = 'http://www.w3.org/2000/svg';
const eyes = (x1, x2, y, r = 2.6, c = '#1d1d24') => `<g class="e-open">${[x1, x2].map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x + r * .35}" cy="${y - r * .35}" r="${r * .32}" fill="#fff"/>`).join('')}</g>`
  + `<g class="e-happy" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round">${[x1, x2].map(x => `<path d="M${x - 3.4} ${y + 1.4}q3.4-5 6.8 0"/>`).join('')}</g>`
  + `<g class="e-sleep" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round">${[x1, x2].map(x => `<path d="M${x - 3.4} ${y}q3.4 3.6 6.8 0"/>`).join('')}</g>`;
const mouth = (y, c = '#1d1d24', w = 4) => `<path class="m-ok" d="M${24 - w} ${y}q${w} ${w * .9} ${w * 2} 0" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path class="m-happy" d="M${24 - w - 1} ${y - 1}h${w * 2 + 2}q-1 ${w * 1.7}-${w + 1} ${w * 1.7}t-${w + 1}-${w * 1.7}z" fill="${c}"/><path class="m-sad" d="M${24 - w} ${y + 2.5}q${w}-${w} ${w * 2} 0" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`;
export const FACES = [
  { name: 'Fox', svg: `<path d="M5 6l12 8q7-2 14 0l12-8q4 18-6 28L24 45 11 34Q1 24 5 6z" fill="#ef7d35"/><path d="M8 27q10-1 16 14 6-15 16-14-1 4-3 7L24 45 11 34q-2-3-3-7z" fill="#fff"/><path d="M9 12l6 4-5 6zM39 12l-6 4 5 6z" fill="#7a3413"/>${eyes(16, 32, 24)}<ellipse cx="24" cy="38" rx="3" ry="2.3" fill="#1d1d24"/>${mouth(41, '#1d1d24', 2.5)}` },
  { name: 'Owl', svg: `<path d="M7 5q8 1 11 5h12q3-4 11-5 1 7-1 11 2 28-16 28T8 16Q6 12 7 5z" fill="#7d64c9"/><path d="M13 32q11 8 22 0-2 12-11 12t-11-12z" fill="#b9a8ea"/><circle cx="16" cy="21" r="8" fill="#fff"/><circle cx="32" cy="21" r="8" fill="#fff"/>${eyes(16, 32, 21, 3.4)}<path d="M20.5 25h7L24 32z" fill="#f7b32b"/>` },
  { name: 'Bear', svg: `<circle cx="10" cy="12" r="7" fill="#8f5f3c"/><circle cx="38" cy="12" r="7" fill="#8f5f3c"/><circle cx="10" cy="12" r="3.5" fill="#c99b72"/><circle cx="38" cy="12" r="3.5" fill="#c99b72"/><circle cx="24" cy="26" r="18" fill="#a9744c"/><ellipse cx="24" cy="33" rx="9" ry="7.5" fill="#ecd0b0"/>${eyes(16, 32, 23)}<ellipse cx="24" cy="30" rx="3" ry="2.2" fill="#1d1d24"/>${mouth(34, '#1d1d24', 3.5)}` },
  { name: 'Frog', svg: `<circle cx="13" cy="13" r="9" fill="#4fb062"/><circle cx="35" cy="13" r="9" fill="#4fb062"/><ellipse cx="24" cy="28" rx="21" ry="16" fill="#4fb062"/><ellipse cx="24" cy="36" rx="15" ry="7.5" fill="#a8dfae"/><circle cx="13" cy="13" r="6" fill="#fff"/><circle cx="35" cy="13" r="6" fill="#fff"/>${eyes(13, 35, 13, 3)}${mouth(28, '#143d1d', 8)}` },
  { name: 'Panda', svg: `<circle cx="9" cy="11" r="7" fill="#24262d" stroke="#8c90a0"/><circle cx="39" cy="11" r="7" fill="#24262d" stroke="#8c90a0"/><circle cx="24" cy="26" r="18.5" fill="#fff" stroke="#d5d7de"/><ellipse cx="15.5" cy="24" rx="5.5" ry="7" transform="rotate(24 15.5 24)" fill="#24262d"/><ellipse cx="32.5" cy="24" rx="5.5" ry="7" transform="rotate(-24 32.5 24)" fill="#24262d"/>${eyes(16, 32, 23.5, 3, '#fff').replace('</g>', '<circle cx="16.4" cy="24" r="1.6" fill="#24262d"/><circle cx="31.6" cy="24" r="1.6" fill="#24262d"/></g>')}<ellipse cx="24" cy="31" rx="2.8" ry="2" fill="#24262d"/>${mouth(35, '#24262d', 3.5)}` },
  { name: 'Lion', svg: `<path d="M24 2l5 4 6-2 3 6 6 2-1 6 4 5-4 5 1 6-6 3-3 6-6-1-5 4-5-4-6 1-3-6-6-3 1-6-4-5 4-5-1-6 6-2 3-6 6 2z" fill="#c4661f"/><circle cx="24" cy="25" r="14" fill="#f7c65a"/>${eyes(18, 30, 22.5)}<path d="M21 28h6l-3 3.5z" fill="#6b2f10"/>${mouth(32, '#6b2f10', 3)}` },
  { name: 'Cat', svg: `<path d="M6 4l11 8q7-1.5 14 0l11-8q3 12 0 20 1 20-18 20T6 24Q3 16 6 4z" fill="#59627d"/><path d="M10 11l5 4-5 5zM38 11l-5 4 5 5z" fill="#f2a7b8"/><path d="M3 29l8 1M3 35l8-2M45 29l-8 1M45 35l-8-2" stroke="#c9cede" stroke-width="1.5" stroke-linecap="round"/>${eyes(16, 32, 24, 3.2, '#ffe27a')}<path d="M21.5 30h5L24 32.8z" fill="#f2a7b8"/>${mouth(35, '#fff', 3)}` },
  { name: 'Robot', svg: `<path d="M24 9V4" stroke="#8b93a5" stroke-width="2.5"/><circle class="lampy" cx="24" cy="4" r="3" fill="#ff6b5e"/><path d="M4 22v10M44 22v10" stroke="#8b93a5" stroke-width="4" stroke-linecap="round"/><rect x="7" y="9" width="34" height="33" rx="8" fill="#a9dff0"/><rect x="11" y="15" width="26" height="14" rx="6" fill="#173542"/>${eyes(18, 30, 22, 2.8, '#7dffd8')}${mouth(34, '#173542', 5)}` }
];
export const faceOf = n => FACES[n] || FACES[0];
// The mascot as an element. Mood is only a class, so changing it is cheap.
export function face(n, cls = '') {
  const w = document.createElement('span'); w.className = 'face ' + cls; w.dataset.face = n ?? 0;
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = faceOf(n).svg;     // our own drawings from above, never user text
  s.style.setProperty('--blink', `${-(Math.random() * 5).toFixed(2)}s`); w.append(s); return w;
}
export function mood(el, m, ms = 1500) {
  if (!el) return; clearTimeout(el._t); el.classList.remove('happy', 'sad', 'sleep'); void el.offsetWidth; if (m) el.classList.add(m); if (m && ms) el._t = setTimeout(() => el.classList.remove(m), ms);
}
