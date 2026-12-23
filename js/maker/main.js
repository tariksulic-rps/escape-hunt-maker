// THE MAKER: what teachers use. Screens: home, edit, print, test, game.
import { backend, DEMO, SINGLE } from '../data/index.js';
import { h, fill, toast } from '../ui/dom.js';
import { howTo } from './help.js';
import { icon } from '../ui/icons.js';
import { SCHOOL, TEACHER_DOMAIN } from '../config.js';
import { home } from './home.js';
import { edit } from './edit.js';
import { print } from './print.js';
import { test } from './test.js';
import { game } from './game.js';
import { certs } from './certs.js';

const root = document.getElementById('app'), api = await backend();
// The address keeps the current screen (#/edit/...). The one-file preview has no address of its own, so there it is only a variable.
let here = ''; const hash = () => (SINGLE ? here : location.hash);
const app = { api, user: null, leave: null, go: to => { if (SINGLE) { here = to; route(); } else if (location.hash === to) route(); else location.hash = to; } };
if (SINGLE) document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#/"]'); if (a) { e.preventDefault(); app.go(a.getAttribute('href')); } });
const main = h('main.m-main'), bar = h('header.m-bar');
const SCREENS = { edit, print, test, game, certs };

function drawBar() {
  fill(bar, h('a.m-logo', { href: '#/' }, h('span.m-mark', icon('qr', 22)), h('b', 'Escape Hunt Maker'), h('span', SCHOOL)), h('div.m-user', h('button.btn.ghost.small', { onclick: howTo }, icon('help', 18), 'How it works'), DEMO ? h('span.tag', { title: 'Hunts are saved only in this browser' }, SINGLE ? 'Preview' : 'Demo mode') : app.user && [h('span', app.user.name), h('button.btn.ghost.small', { onclick: async () => { await api.signOut(); location.hash = '#/'; location.reload(); } }, 'Sign out')]));
}
async function route() {
  await app.leave?.(); app.leave = null; document.body.className = 'maker'; document.querySelectorAll('dialog').forEach(d => d.remove());
  if (!app.user) return welcome(); if (!app.user.teacher) return notTeacher();
  const [, name, id] = hash().split('/'); fill(main, h('p.dim.pad', 'Loading…')); scrollTo(0, 0);
  try { await (SCREENS[name] || home)(app, main, id); } catch (e) { console.error(e); fill(main, h('div.empty', h('h1', 'This page did not open'), h('p', e.code === 'permission-denied' ? 'Your account may not open it.' : 'Check your internet and try again.'), h('a.btn', { href: '#/' }, 'Back to my hunts'))); }
}
function welcome() {
  fill(main, h('div.welcome', h('div', h('h1', 'Turn your school into an escape room'), h('p', 'Choose a theme, add puzzles from your subject and print the QR cards. Teams play on one phone while the big screen shows who is winning.'),
    h('button.btn.big', { onclick: async () => { try { app.user = await api.signIn(); drawBar(); route(); } catch (e) { if (!/closed|cancel/.test(e.code || '')) toast('Sign-in did not work. Allow pop-ups for this page and try again.', 'bad'); } } }, 'Sign in with your school account'), h('p.dim', 'Students do not need an account. They join with the code on the big screen.'))));
}
const notTeacher = () => fill(main, h('div.empty', h('h1', 'This account cannot make hunts'), h('p', `Sign in with your @${TEACHER_DOMAIN} account, or ask the person who runs this site to add ${app.user.email}.`), h('button.btn', { onclick: async () => { await api.signOut(); app.user = null; drawBar(); welcome(); } }, 'Use another account')));

app.user = await api.init().catch(() => null); if (app.user && !app.user.email && !DEMO) app.user = null;
fill(root, bar, main); drawBar(); addEventListener('hashchange', route); route();
