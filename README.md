# Escape Hunt Maker

Make a QR-code escape hunt for any class or event: choose a theme, add puzzles, say how many teams, print the cards. Teams play on one phone, the big screen shows the live race.

It grew out of [LOCKDOWN](https://github.com/tariksulic-rps/it-week-escape-hunt), the IT Week 2026 hunt at Richmond Park International Secondary School in Sarajevo.

![Ready-made hunts](docs/images/home.png)

## What it does

| | |
|---|---|
| **7 themes** | Lockdown, Lights Out, The Lost Workshop, Quarantine Lab, The Missing Page, Campus, Red Base. Colours, story and words can be changed for every hunt. |
| **17 kinds of puzzles** | Question, quiz lock, put in order, match the pairs, number lock, listen and write, word search, broken picture, photo mission, challenge with a judge, hidden in a text, letter cards, cipher with a key card, shifted alphabet, Morse light, password terminal, reading code. |
| **7 ready-made hunts** | A sleepover, the first school day, ICT, biology, history, mathematics and English. |
| **Passwords for each team** | Teams get different questions, numbers or words, so sharing answers does not help. |
| **English and Bosnian** | Phones, big screen, printed sheets and certificates. The teacher pages are in English. |
| **For students** | Badges, free hints for careful teams, a hidden golden card, mascots that wave to the big screen. |
| **Different routes** | Teams start at different places, so they do not queue or follow each other. |
| **Print page** | Checklist, QR cards and puzzle sheets on A4. The same cards work every time the hunt is launched. |
| **Live game** | Big screen with the race, page for the teacher: pause, message to all phones, photos to approve, help for one team, more time, more teams. Results show the hardest puzzle and the most common wrong answers, with certificates to print and a file for Excel. |
| **Animated** | Team mascots that react and race on the big screen, a moving background for each theme, a start countdown, locks that open, a winners' reveal. Switched off when a device asks for reduced motion. |
| **Try it** | Play your own hunt next to a pretend big screen before anybody else sees it. |

![Editor](docs/images/editor.png)
![Phones](docs/images/phones.png)
![Big screen](docs/images/big-screen.png)

## Start

**Just look:** `python3 tools/serve.py`, then open <http://localhost:8080/maker.html>. Without a Firebase config the site is in demo mode: everything works, but only inside one browser.

**Use it with real phones:** follow [docs/SETUP.md](docs/SETUP.md) once (about 15 minutes).

| Page | For |
|---|---|
| `maker.html` | teachers |
| `index.html` | students (the QR codes lead here) |
| `tv.html?g=CODE` | the big screen |

## Guides

- [docs/SETUP.md](docs/SETUP.md): connect Firebase and put the site online
- [docs/HOW-TO.md](docs/HOW-TO.md): six short steps to send to anyone
- [docs/TEACHERS.md](docs/TEACHERS.md): how to make and run a hunt, one page for colleagues
- [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md): add a theme, a puzzle type or a ready-made hunt

## How it is built

Plain HTML, CSS and JavaScript. No build step: what is in this folder is what runs.

```
js/config.js      settings (Firebase, school, who may make hunts)
js/themes/        themes, only data
js/puzzles/       one file for each kind of puzzle
js/templates/     ready-made hunts, only data
js/ui/            drawing: puzzles, mascots (faces.js), animations (motion.js)
js/core/          turns a hunt into each team's own version, ranking, answers
js/data/          the database: local.js (demo) and firebase.js (real), same functions
js/maker/ play/ tv/   the three pages
firestore.rules   who may read and write what
tools/test/       tests
```

**Why students cannot find the answers.** The teacher's browser makes all passwords when a game is launched and stores them where phones cannot read. When a team answers, `firestore.rules` compares the guess with the password on Google's side. Puzzles, clues and hints open one at a time in the same way. Nothing about a real game is stored in this repository.

**Tests:** `node tools/test/run.mjs` (Node 20 or newer, nothing to install). They play full games against the demo database and against the real rules file, and try to cheat in more than 30 ways. The rules run in a small engine written for this project, not in Google's own emulator, so play one real test game after the first setup.

## License

MIT, see [LICENSE](LICENSE). Libraries in `vendor/`: Firebase (Apache 2.0), jsQR (Apache 2.0), qrcode-generator (MIT). Fonts in `fonts/`: SIL Open Font License.
