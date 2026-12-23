// READY-MADE HUNTS. A teacher starts from one of these and changes what they like.
// place = where the QR card hangs (only the teacher sees it), riddle = the clue students get. Leave both out = no QR card, opens by itself.
export const TEMPLATES = [
  {
    id: 'lights-out', blurb: 'For an evening with 6 to 12 students in the dormitory. Short, active, and it ends at the movie room door.',
    title: 'Lights Out', subject: 'Sleepover', themeId: 'lightsout',
    settings: { teams: 4, teamSize: 3, clock: 'together', limitMin: 45, mixed: true },
    stops: [
      { type: 'quiz', title: 'Do you know this place?', place: 'Common room, near the TV', riddle: 'Everyone sits here and nobody wants to leave. Look near the biggest screen.',
        cfg: { quiz: 'How many minutes are there in a whole day?\n* 1440\n- 1240\n- 2400\n- 3600\n\nWhich of these mountains is NOT near Sarajevo?\n* Velež\n- Trebević\n- Igman\n- Bjelašnica\n\nA pizza is cut into 8 slices. Three friends eat 2 slices each. What part is left?\n* One quarter\n- One third\n- One half\n- One eighth\n\nWhich year were the Winter Olympics in Sarajevo?\n* 1984\n- 1980\n- 1988\n- 1994' } },
      { type: 'judge', title: 'Human knot', place: 'Hallway with the most space', riddle: 'You need room to move for this one. Go to the widest part of the hallway.',
        cfg: { task: 'Stand in a circle and close your eyes. Everyone takes two different hands. Open your eyes and untie the knot without letting go.\n\nOnly 2 or 3 people in the team? Stand back to back, link arms, sit down together and stand up again without using your hands.', judge: 'the teacher on duty' } },
      { type: 'cards', title: 'Letters in the dark', cfg: { style: 'sum', max: '10', area: 'on the stairs' } },
      { type: 'morse', title: 'Torch signal', place: 'Kitchen, on the fridge', riddle: 'It is cold inside and there is always a light when you open the door.', cfg: { words: 'SNACK\nSOCKS\nDREAM\nMOVIE\nPIZZA\nSTARS\nTORCH' } },
      { type: 'terminal', title: 'The alarm panel', place: 'Next to the main entrance', riddle: 'The last person in must always check this. Go where the building begins.', cfg: {} }
    ],
    final: { on: true, place: 'Door of the movie room', riddle: 'All the lights lead to one door. The film is waiting behind it.' }
  },
  {
    id: 'lockdown', blurb: 'The IT Week hunt, rebuilt: cipher, server log, binary stairs, code tracing, Morse light and the terminal.',
    title: 'LOCKDOWN', subject: 'ICT', themeId: 'lockdown',
    settings: { teams: 25, teamSize: 3, clock: 'own', limitMin: 0, mixed: false },
    stops: [
      { type: 'shift', title: 'Boot password', story: 'Every system has a weak spot. BYTE left the first password in plain sight.', cfg: { style: 'ascii', tell: true, words: 'PIXEL\nMOUSE\nCLOUD\nROBOT\nCACHE\nINPUT' } },
      { type: 'cipher', title: 'Library cipher', place: 'Library', riddle: 'Thousands of pages, very little noise. The next access point is where the books live.', story: 'BYTE swapped every letter for a different one.' },
      { type: 'coords', title: 'Server log', place: 'Canteen', riddle: 'Here bytes become bites. Find the access point where you eat.',
        cfg: { text: 'BYTE started the night job at zero hundred\nUSER admin opened a very quiet window\nWARNING unknown device joined the network\nBACKUP of all grades finished with no errors\nJOKE why was the computer cold it left windows open\nPRINTER on floor two wants more paper again\nCAMERA four saw a fox near the exit\nKEYBOARD in the lab is missing the letter Z\nQUEUE is full so please wait five minutes\nVIRUS scan found one hundred cookies\nMEMORY is low but hope is high\nEXIT code zero means everything went well' } },
      { type: 'cards', title: 'Staircase bits', cfg: { style: 'binary', max: '14', area: 'on the stairs' }, story: 'BYTE ran around the school and dropped letter cards on the stairs.' },
      { type: 'trace', title: 'Python brain', place: 'Main entrance', riddle: 'Every morning all users log in through this door.', cfg: { prog: 'list', lang: 'py' } },
      { type: 'morse', title: 'Signal from the server', place: 'Noticeboard next to the IT lab', qr: false, story: 'BYTE does not talk to humans. But it blinks.', cfg: {} },
      { type: 'terminal', title: 'Terminal hack', place: 'IT lab', riddle: 'Go to where the machines live. A terminal is waiting for you.', cfg: {} },
      { type: 'trace', title: 'Infinite loop?', story: 'BYTE thinks this loop never ends. Prove it wrong.', cfg: { prog: 'loop', lang: 'py' } }
    ],
    final: { on: true, place: "IT teacher's office", riddle: 'The last access point is guarded by a human. Find an IT teacher.' }
  },
  {
    id: 'cell-lab', blurb: 'One lesson on cells. Works inside the classroom and the corridor next to it.',
    title: 'The Escaped Cell', subject: 'Biology', themeId: 'lab',
    settings: { teams: 8, teamSize: 3, clock: 'together', limitMin: 35, mixed: true },
    stops: [
      { type: 'match', title: 'Who does what?', place: 'Classroom door', riddle: 'You came in through it this morning.', cfg: { ask: 'Match each part of the cell with its job.', pairs: 'Nucleus = Keeps the DNA and controls the cell\nMitochondrion = Releases energy from food\nRibosome = Builds proteins\nCell membrane = Decides what goes in and out\nChloroplast = Makes sugar with light' } },
      { type: 'quiz', title: 'Plant or animal?', place: 'Classroom window', riddle: 'A plant would love this spot. Look for the most light.',
        cfg: { quiz: 'Which part do plant cells have, but animal cells do not?\n* Cell wall\n- Nucleus\n- Mitochondrion\n- Cell membrane\n\nWhat gives leaves their green colour?\n* Chlorophyll\n- Cellulose\n- Haemoglobin\n- Glucose\n\nWater moves through a membrane by ...\n* osmosis\n- digestion\n- mitosis\n- evaporation\n\nWhich cell has no nucleus?\n* Bacterium\n- Leaf cell\n- Nerve cell\n- Muscle cell' } },
      { type: 'number', title: 'Under the microscope', place: 'The back of the room', riddle: 'The quietest students like to sit there.', cfg: { text: 'Your microscope makes things {m} times bigger. In the picture a cell is {s} mm wide. How wide is the real cell in micrometres? (1 mm = 1000 micrometres)', vars: 'm = 100, 200, 400\ns = 4..12 step 2', formula: 's / m * 1000', decimals: '0', unit: 'µm' } },
      { type: 'order', title: 'Small to big', cfg: { ask: 'From the smallest to the biggest', items: 'Atom\nMolecule\nCell\nTissue\nOrgan\nOrganism' } }
    ],
    final: { on: true, place: "Teacher's desk", riddle: 'Bring your final word to the person who started all this.' }
  },
  {
    id: 'old-town', blurb: 'Sarajevo history as a walk around the school. Easy to move to the real Baščaršija.',
    title: 'The Lost Workshop', subject: 'History', themeId: 'workshop',
    settings: { teams: 8, teamSize: 4, clock: 'together', limitMin: 45, mixed: true },
    stops: [
      { type: 'order', title: 'Five centuries, one city', place: 'Map or history classroom', riddle: 'The whole world hangs on one wall there.', cfg: { ask: 'From the oldest to the newest', items: 'Isa-beg Ishaković builds the first governor\'s court (saraj)\nGazi Husrev-beg\'s mosque is built\nThe first tram runs in Sarajevo\nThe City Hall (Vijećnica) opens\nSarajevo hosts the Winter Olympics' } },
      { type: 'coords', title: 'The coppersmith\'s letter', place: 'Library', riddle: 'He could not read, but he loved the smell of old paper.',
        cfg: { text: 'My dear friend, when you read this I will be far away\nThe street of the coppersmiths is quiet tonight\nI put my best work behind a door that has no name\nWalk past the clock tower and listen to the hammers\nDrink one coffee slowly and look at every sign\nThe old bridge knows more stories than the archive\nKeep the lantern low and do not hurry\nWhat I made with these hands belongs to the city', words: 'COPPER\nBRIDGE\nTOWER\nCOFFEE\nLANTERN\nHAMMER' } },
      { type: 'question', title: 'A name to know', place: 'Main entrance', riddle: 'Merchants entered the city through a gate. So do you, every morning.', cfg: { bank: 'Sarajevo gets its name from a Turkish word for a palace or court. What is the word?\n= Saraj | Saray\n\nWhich river runs through the old town of Sarajevo?\n= Miljacka\n? Bosna: Close! That river starts at Ilidža\n\nWhat is the name of the old market quarter in Sarajevo?\n= Baščaršija | Bascarsija' } },
      { type: 'judge', title: 'The hammer rhythm', cfg: { task: 'Coppersmiths worked in rhythm. Make a rhythm with your hands and the table. Everyone in the team plays a different part, for 20 seconds, without stopping.', judge: 'your teacher' } }
    ],
    final: { on: true, place: 'The last door in the corridor', riddle: 'A door that has no name, at the very end.' }
  },
  {
    id: 'red-base', blurb: 'Maths under pressure. Every team gets different numbers, so copying does not work.',
    title: 'Red Base', subject: 'Mathematics', themeId: 'redbase',
    settings: { teams: 8, teamSize: 3, clock: 'together', limitMin: 40, mixed: true },
    stops: [
      { type: 'number', title: 'The rover', place: 'Classroom door', riddle: 'Every trip outside begins here.', cfg: { text: 'A rover drives {v} metres per second for {t} seconds, then turns and drives {b} metres back. How far is it from the base, in metres?', vars: 'v = 3..9\nt = 20..60 step 10\nb = 10..50 step 10', formula: 'v * t - b', decimals: '0', unit: 'm' } },
      { type: 'number', title: 'The antenna', place: 'Next to the tallest thing in the corridor', riddle: 'Signals travel best from high places.', cfg: { text: 'A cable goes from the top of an antenna to the ground. The antenna is {h} m high and the cable touches the ground {d} m from its foot. How long is the cable? Give your answer in metres.', vars: 'h = 6..14\nd = 3..9', formula: 'sqrt(h^2 + d^2)', decimals: '1', unit: 'm' } },
      { type: 'number', title: 'Unknown pressure', place: 'By the window', riddle: 'Only a sheet of glass is between you and the outside.', cfg: { text: 'Solve for x:\n{a}x + {b} = {c}x + {d}', vars: 'a = 5..9\nb = 2..9\nc = 2..4\nd = 20..60 step 5', formula: '(d - b) / (a - c)', decimals: '2' }, hint: 'Put every x on the left side and every number on the right side. Then divide.' },
      { type: 'shift', title: 'Radio message', cfg: { style: 'caesar', tell: true } }
    ],
    final: { on: true, place: "Teacher's desk", riddle: 'Only the flight director can approve the launch.' }
  },
  {
    id: 'missing-page', blurb: 'English vocabulary and reading, made for the library.',
    title: 'The Missing Page', subject: 'English', themeId: 'missingpage',
    settings: { teams: 8, teamSize: 3, clock: 'together', limitMin: 40, mixed: true },
    stops: [
      { type: 'match', title: 'Say it another way', place: 'Dictionaries shelf', riddle: 'All the words in the world live here, in perfect order.', cfg: { ask: 'Match each idiom with its meaning.', pairs: 'Read between the lines = Understand what is not said\nTurn over a new leaf = Start again in a better way\nDo not judge a book by its cover = Looks can be wrong\nBy the book = Exactly as the rules say\nIn my good books = Someone I am happy with' } },
      { type: 'quiz', title: 'The careful editor', place: 'Reading corner', riddle: 'The softest chairs in the library know this secret.',
        cfg: { quiz: 'Choose the correct sentence.\n* She has lived here since 2020.\n- She lives here since 2020.\n- She is living here since 2020.\n\nIf I ___ you, I would apologise.\n* were\n- am\n- will be\n\n"The wind whispered through the trees." This is ...\n* personification\n- a simile\n- hyperbole\n\nWhich word is closest to "reluctant"?\n* unwilling\n- excited\n- careless' } },
      { type: 'coords', title: 'Notes in the margin', place: 'Librarian\'s desk', riddle: 'She knows where every book is, even this one.',
        cfg: { text: 'Whoever tore out the page was in a hurry\nThere is ink on the carpet and dust on the chair\nThe window was open but the curtain did not move\nA cup of tea stood on the table and it was still warm\nNobody heard a sound except the ticking clock\nThe thief loves poems because one verse was underlined\nLook for a quiet person with a very good memory\nEvery story leaves a trace if you know how to read', words: 'CHAPTER\nLETTER\nVERSE\nSTORY\nPOEM\nTHEATRE' } },
      { type: 'cipher', title: 'The thief\'s alphabet', place: 'Poetry shelf', riddle: 'Short lines, big feelings. Find the shelf.', cfg: { words: 'AUTHOR\nMYSTERY\nHERO\nTITLE\nRHYME' } }
    ],
    final: { on: true, place: 'Library exit', riddle: 'A story is over when you walk out of the door.' }
  }
];
TEMPLATES.splice(2, 0, {
  id: 'first-day', blurb: 'New students find the places they need, meet the people there and finish as a team. Also good for an open day.',
  title: 'First Day', subject: 'School tour', themeId: 'campus',
  settings: { teams: 10, teamSize: 4, clock: 'together', limitMin: 40, mixed: true },
  bonus: { on: true, place: 'Behind the trophy cabinet', minutes: 3 },
  stops: [
    { type: 'wordsearch', title: 'What is in your bag?', place: 'Main entrance', riddle: 'Everyone comes through here in the morning, and faster in the afternoon.', cfg: { words: 'PENCIL\nNOTEBOOK\nTIMETABLE\nCHARGER\nWATER\nTEXTBOOK\nCALCULATOR\nSNACK', level: 'easy' } },
    { type: 'judge', title: 'Say hello', place: 'School office', riddle: 'Lost your card? Late again? The people here know what to do.', cfg: { task: 'Go in politely, say good morning, and introduce every person in your team by name. Ask one question about the school.', judge: 'the person in the office' } },
    { type: 'coords', title: 'Quiet, please', place: 'Library', riddle: 'The only room where nobody minds if you say nothing.', cfg: { text: 'Welcome to our library\nYou can borrow two books for two weeks\nPlease bring them back so others can read them too\nPhones are fine here if they stay silent\nThe quiet corner is perfect before a test\nAsk us when you cannot find a book\nEvery question is a good question', words: 'BOOK\nQUIET\nREAD\nWEEK\nPHONE' } },
    { type: 'photo', title: 'Best place for lunch', place: 'Canteen', riddle: 'Follow the smell when the bell rings at noon.', cfg: { task: 'Find the table where your whole team fits. Take a photo of the table with four different things from your bags arranged as a smile.' } },
    { type: 'order', title: 'Morning routine', cfg: { ask: 'What is the best order for a school morning?', items: 'Wake up when the alarm rings\nEat breakfast\nPack the last book\nLeave the house\nWalk into the first lesson' } }
  ],
  final: { on: true, place: 'Your own classroom', riddle: 'You will spend more time here than anywhere else in the building.' }
});
