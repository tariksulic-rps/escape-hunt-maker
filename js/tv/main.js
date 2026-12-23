import { backend } from '../data/index.js';
import { mountTv } from './app.js';
import { h } from '../ui/dom.js';
const g = (new URLSearchParams(location.search).get('g') || '').toUpperCase(), root = document.getElementById('app'), api = await backend();
if (!g) root.append(h('form.tv-ask', { onsubmit: e => { e.preventDefault(); const q = new URLSearchParams(location.search); q.set('g', e.target.elements[0].value.trim().toUpperCase()); location.search = q; } }, h('label', 'Game code', h('input', { maxLength: 5, autocomplete: 'off' })), h('button.btn', 'Show the game')));
else { await api.init({ student: true }); mountTv(root, { api, game: g }); document.addEventListener('dblclick', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())); navigator.wakeLock?.request('screen').catch(() => {}); }
