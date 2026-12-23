import { FIREBASE, SITE_URL } from '../config.js';
import { localBackend } from './local.js';
export { HuntError } from './util.js';
const q = new URLSearchParams(globalThis.location?.search || '');
export const SINGLE = !!globalThis.HUNT_PREVIEW;          // the one-file preview made by tools/build-demo.mjs
export const DEMO = SINGLE || !FIREBASE.apiKey || q.has('demo');
let api;
export async function backend() {
  if (!api) api = DEMO ? localBackend({ device: q.get('phone') || 'me' }) : (await import('./firebase.js')).firebaseBackend(await import('../../vendor/firebase.js'));
  return api;
}
// Links. Station cards have no game code inside, so the same printed cards work for every class.
export const site = () => SITE_URL || location.origin + location.pathname.replace(/[^/]*$/, '');
const extra = () => (q.has('demo') ? '&demo=1' : '');
export const links = {
  play: h => `${site()}?g=${h}${extra()}`,
  station: code => `${site()}?s=${code}${extra()}`,
  tv: h => `${site()}tv.html?g=${h}${extra()}`,
  maker: (hash = '') => `${site()}maker.html${extra().replace('&', '?')}${hash}`
};
