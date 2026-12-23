// Makes one HTML file with the whole maker inside (demo mode), handy for showing it to colleagues.
//   npm install --no-save esbuild && node tools/build-demo.mjs   ->  dist/preview.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const js = await build({ entryPoints: ['js/maker/main.js'], bundle: true, minify: true, format: 'esm', write: false, external: ['*/vendor/firebase.js', './firebase.js'], charset: 'utf8' });
const css = ['fonts', 'base', 'motion', 'phone', 'tv', 'maker', 'print'].map(n => readFileSync(`css/${n}.css`, 'utf8')).join('\n').replace(/url\(\.\.\/fonts\/([^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync('fonts/' + f).toString('base64')})`);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/preview.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Escape Hunt Maker</title><meta name="claude:search" content="A tool for teachers to make a QR-code escape hunt (escape room, scavenger hunt) for a class or school event. Choose one of six themes, add puzzles, set the teams, see the printed cards and try the whole hunt on a pretend phone next to a live leaderboard. Teal and white tool with colourful themed previews."><style>${css}</style></head><body class="maker"><div id="app"></div><script>window.HUNT_PREVIEW = true;</script><script type="module">${js.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body></html>`);
console.log('dist/preview.html');
