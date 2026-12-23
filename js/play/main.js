import { backend, DEMO } from '../data/index.js';
import { mountPhone } from './app.js';
import { h } from '../ui/dom.js';
const q = new URLSearchParams(location.search), root = document.getElementById('app');
const api = await backend();
try {
  await api.init({ student: true });
  mountPhone(root, { api, game: (q.get('g') || '').toUpperCase() || null, station: q.get('s'), id: q.get('phone') || '',
    onGame() { const keep = new URLSearchParams(); for (const k of ['demo', 'phone']) if (q.has(k)) keep.set(k, q.get(k)); history.replaceState(null, '', location.pathname + (String(keep) ? '?' + keep : '')); } });
  if (DEMO) document.body.append(h('p.demo', 'Demo: this game lives only in this browser.'));
} catch (e) { console.error(e); root.append(h('div.phone-app.world.plain', h('div.phone-in', h('div.card', h('h1', 'Not connected'), h('p', 'The game could not open. Check the internet and reload the page.'), h('button.btn.wide', { onclick: () => location.reload() }, 'Reload'))))); }
