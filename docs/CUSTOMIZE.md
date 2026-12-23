# Change and extend

After every change run `node tools/test/run.mjs`. It checks all themes, puzzles and ready-made hunts.

## A new theme

Open `js/themes/index.js`, copy one block, change it. It appears everywhere by itself.

- `colors`: seven colours and one for mistakes. The test tells you if a pair is hard to read.
- `fonts`: `display` for titles, `body` for text, `scale` makes titles bigger or smaller. New font files go into `fonts/` and `css/fonts.css`.
- `pattern`: `scan`, `stars`, `hammer`, `hazard`, `ruled` or `dunes`. A new one is one line in `css/base.css`.
- `words`: the story and the messages. The Bosnian version goes into `js/themes/bs.js`.
- `list`: words the puzzles may use as passwords, 4 to 8 letters.

## Mascots and animations

- Mascots are small drawings in `js/ui/faces.js`. Add new ones at the end of the list.
- The moving background of each theme is one line in `WEATHER` in `js/ui/motion.js`. All other animations are in that file and in `css/motion.css`.
- Keep the rules written at the top of `motion.js`: motion answers something that happened, is short, never hides text, and stops when the device asks for less motion.

## A new kind of puzzle

1. Copy a file in `js/puzzles/`, for example `match.js`.
2. Fill in:

| Part | What it is |
|---|---|
| `id`, `name`, `group`, `icon`, `blurb` | how it looks in "Add a puzzle" |
| `fields`, `defaults` | the form for the teacher (`text`, `textarea`, `select`, `toggle`, `image`) |
| `check(cfg, ctx)` | list of problems in plain words, empty when everything is fine |
| `make(cfg, ctx)` | one team's version: `{ blocks, answers, shown, input, hint?, replies? }` |
| `materials(cfg, ctx)` | optional, things to print |

3. Add it to the list in `js/puzzles/index.js`.

`ctx.rng` gives each **team** something different. `ctx.fixed` is the same for the whole **hunt**: use it for everything that is printed.

Ready-made `blocks`: `text`, `big`, `code`, `note`, `table`, `morse`, `image`, `say`, `grid`, `words`. Ready-made `input` modes: `text`, `quiz`, `order`, `match`, `grid`, `tiles`, `photo`. New ones go into `js/ui/puzzle.js`, new printed sheets into `mat` in `js/maker/print.js`.

## A new ready-made hunt

Easiest way: make it in the Maker, press **Save as a file**, and give the file to a colleague, who opens it with **Open a file**. To put it on the first page for everyone, add it to `js/templates/index.js` in the short form used there.

## Another language

All texts for students are in `js/core/lang.js`: the English text is the key, the block `BS` holds the Bosnian one. Add a block for a new language, add it to `LANGS`, and add its themes next to `js/themes/bs.js`. The test finds every missing sentence.

## Other texts

- Student phone: `js/play/app.js` · big screen: `js/tv/app.js` · teacher pages: `js/maker/`
- School name, teacher domain, largest number of teams: `js/config.js`

## One file to show around

`npm install --no-save esbuild && node tools/build-demo.mjs` makes `dist/preview.html`, the whole maker in one file, in demo mode.
