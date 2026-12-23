import { BOSNIAN } from './bs.js';
// THEMES. A theme is only data: colours, fonts, words. To add one, copy a block, give it a new id, done.
//  colours: bg page · panel card · text · dim second text · accent main colour (buttons) · onAccent text on it · second highlight
//  words:   gate = the next puzzle needs a QR card · finish = big words at the end · good = after each solved puzzle. Bosnian versions are in bs.js.
const T = [
  {
    id: 'lockdown', name: 'Lockdown', tag: 'A rogue AI has locked the school server', fits: 'ICT, computer science, any IT Week',
    colors: { bg: '#0d1117', panel: '#161b22', text: '#e6edf3', dim: '#98a2ad', accent: '#3ddc84', onAccent: '#0d1117', second: '#ffd23f', bad: '#ff7b72' },
    fonts: { display: "'Press Start 2P', monospace", body: "'JetBrains Mono', monospace", scale: 0.62 }, pattern: 'scan',
    words: { gate: 'This layer is locked', finish: 'System unlocked',
      intro: 'A rogue AI called BYTE has locked the school server. Crack every security layer before it takes over the network.',
      win: 'BYTE gives up and wants to be your friend.',
      good: ['Layer open. BYTE did not expect you to be that fast.', 'Decoded. BYTE is getting nervous.', 'Access granted.', 'Correct. Faster than the processor.', 'Firewall down. Keep going.'] },
    list: 'PIXEL CLOUD ROUTER SERVER PYTHON BINARY CURSOR SCREEN MEMORY TABLET LAPTOP DEBUG LOGIC ARRAY INPUT MOUSE EMAIL TOKEN SCRIPT FOLDER WIDGET BROWSER NETWORK PROGRAM KEYBOARD PASSWORD'
  },
  {
    id: 'lightsout', name: 'Lights Out', tag: 'The power is gone and the movie room is locked', fits: 'Sleepovers, camps, evening events',
    colors: { bg: '#1c1a3f', panel: '#2a2759', text: '#f6f2ff', dim: '#b9b4de', accent: '#ffc857', onAccent: '#1c1a3f', second: '#ff8fa3', bad: '#ff9d9d' },
    fonts: { display: "'Bricolage Grotesque', sans-serif", body: "'Bricolage Grotesque', sans-serif", scale: 1 }, pattern: 'stars',
    words: { gate: 'It is dark here. Find the next switch', finish: 'Lights on',
      intro: 'Somebody switched off the building and locked the movie room. Every switch you repair brings back one light. The last one opens the door.',
      win: 'The lights are back. The best seats in the movie room are yours.',
      good: ['One light is back on.', 'Click. You can see the corridor again.', 'That switch works. On to the next one.', 'The fuse box is humming.', 'Brighter already.'] },
    list: 'PILLOW BLANKET CANDLE MIDNIGHT POPCORN MOVIE SNACK TORCH DREAM SOCKS SWITCH SHADOW CORRIDOR PIZZA TICKET BOARD CARDS FRIENDS WINDOW STARS'
  },
  {
    id: 'workshop', name: 'The Lost Workshop', tag: 'A coppersmith hid his best work in the old town', fits: 'History, geography, art, culture days',
    colors: { bg: '#123a36', panel: '#1b4c46', text: '#f3efe2', dim: '#a9c6bd', accent: '#e39a5b', onAccent: '#1d1408', second: '#f0d9a0', bad: '#ffab91' },
    fonts: { display: "'Vollkorn', serif", body: "'Vollkorn', serif", scale: 1.05 }, pattern: 'hammer',
    words: { gate: 'The next mark is somewhere else', finish: 'The workshop is found',
      intro: 'An old coppersmith left his finest work in a hidden workshop. He engraved the way there, one mark at a time.',
      win: 'You found the workshop, and everything he left in it.',
      good: ['The mark fits.', 'You read it as he meant it.', 'One mark closer to the door.', 'He would have hired you.', 'The copper shines. Go on.'] },
    list: 'COPPER HAMMER BRIDGE MARKET BAZAAR COFFEE RIVER STONE CLOCK TOWER CRAFT GUILD MERCHANT TRAVEL SILVER LANTERN CARPET EMPIRE ARCHIVE'
  },
  {
    id: 'lab', name: 'Quarantine Lab', tag: 'The lab doors shut. Only correct results open them', fits: 'Biology, chemistry, physics, health',
    colors: { bg: '#f7d516', panel: '#fffdf0', text: '#17181a', dim: '#5a5630', accent: '#17181a', onAccent: '#ffe94f', second: '#00695c', bad: '#b3261e' },
    fonts: { display: "'Barlow Condensed', sans-serif", body: "'Barlow', sans-serif", scale: 1.25 }, pattern: 'hazard',
    words: { gate: 'This chamber is sealed', finish: 'Quarantine lifted',
      intro: 'A sample has escaped and the lab has sealed itself. Each chamber opens only when your result is correct.',
      win: 'The sample is safe and so are you. Take off the goggles.',
      good: ['Result confirmed. Chamber open.', 'The reading is stable.', 'Good lab work.', 'Correct. Decontamination started.', 'The seal is broken. Move on.'] },
    list: 'ENZYME OXYGEN CARBON NEURON PLASMA MAGNET PHOTON PROTON ENERGY FUSION CELLS LASER VIRUS PRISM ATOMS SAMPLE MITOSIS NUCLEUS ELECTRON MOLECULE'
  },
  {
    id: 'missingpage', name: 'The Missing Page', tag: 'Someone tore the last page out of the book', fits: 'Languages, literature, library week',
    colors: { bg: '#dfe6f3', panel: '#ffffff', text: '#1b2650', dim: '#56608a', accent: '#1b2650', onAccent: '#ffffff', second: '#c2143a', bad: '#b00020' },
    fonts: { display: "'Courier Prime', monospace", body: "'Courier Prime', monospace", scale: 1.05 }, pattern: 'ruled',
    words: { gate: 'The next chapter is not here', finish: 'The end',
      intro: 'The last page of a very rare book is missing. The thief left notes between the lines. Read carefully.',
      win: 'The page is back where it belongs. Case closed.',
      good: ['You read between the lines.', 'That clue checks out.', 'New chapter.', 'The thief is running out of paper.', 'Underlined, circled, solved.'] },
    list: 'AUTHOR POEM NOVEL VERSE STORY SONNET RHYME DRAMA HERO PLOT TITLE LETTER CHAPTER THEATRE LIBRARY PARAGRAPH METAPHOR DIALOGUE COMEDY TRAGEDY'
  },
  {
    id: 'campus', name: 'Campus', tag: 'Find your way around the school', fits: 'First school day, open day, visitors',
    colors: { bg: '#0e5058', panel: '#1b646d', text: '#ffffff', dim: '#d6ebe8', accent: '#eb5e42', onAccent: '#1d0a05', second: '#ffd9a0', bad: '#ffd3ca' },
    fonts: { display: "'Montserrat', sans-serif", body: "'Montserrat', sans-serif", scale: .95 }, pattern: 'bend',
    words: { gate: 'The next station is waiting', finish: 'Welcome aboard',
      intro: 'Get to know the school the fun way. Every station is a place you will need.',
      win: 'Now you know where everything is. See you in class.',
      good: ['Well done, one more place you know.', 'That is right. Remember this place.', 'Good. On to the next one.', 'You walk around like you have been here for years.', 'Almost one of us.'] },
    list: 'SCHOOL LESSON FRIEND SPORT MUSIC SCIENCE PENCIL PROJECT TALENT LEADER STUDENT COURAGE LIBRARY'
  },
  {
    id: 'redbase', name: 'Red Base', tag: 'The air is running out and the base computer wants proof', fits: 'Maths, physics, engineering',
    colors: { bg: '#5a1d14', panel: '#702a1d', text: '#ffeee3', dim: '#eab9a3', accent: '#8ff0e4', onAccent: '#2c0d08', second: '#ffd08a', bad: '#ffc2b3' },
    fonts: { display: "'Chakra Petch', sans-serif", body: "'Chakra Petch', sans-serif", scale: 1 }, pattern: 'dunes',
    words: { gate: 'This airlock is closed', finish: 'Lift-off',
      intro: 'Your base on Mars is losing air. The computer opens each airlock only for a crew that can do the maths.',
      win: 'Engines on. You are going home.',
      good: ['Airlock open. Pressure is stable.', 'The computer agrees with you.', 'Correct. Oxygen is up two percent.', 'Navigation has the numbers.', 'Crew approved.'] },
    list: 'ORBIT ROCKET CRATER GRAVITY PLANET SIGNAL OXYGEN ROVER COMET LAUNCH VECTOR RADIUS NUMBER SQUARE ANGLE GRAPH SPACE CREW MARS ENGINE'
  }
];
export const THEMES = T.map(t => ({ ...t, list: t.list.split(' ') }));
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

// A hunt may change colours and words of its theme. This gives the finished theme that phones, TV and print use.
export function themeOf(design) {
  const b = themeById(design.themeId);
  const local = design.lang === 'bs' ? BOSNIAN[b.id] : null;
  const words = { ...b.words, ...local?.words, ...Object.fromEntries(Object.entries(design.words || {}).filter(([, v]) => v)) };
  return { id: b.id, name: b.name, fonts: b.fonts, pattern: b.pattern, list: local ? local.list.split(' ') : b.list, colors: { ...b.colors, ...(design.colors || {}) }, words };
}
