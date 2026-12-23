// ---------------------------------------------------------------
//  SETTINGS. This is the only file you must change to go live.
// ---------------------------------------------------------------

// 1. Paste your Firebase web config here (docs/SETUP.md shows where to find it).
//    It is not a secret: it only says which project to talk to. firestore.rules decides who may do what.
//    While apiKey is empty, the whole site runs in DEMO MODE: everything works, but only inside one browser.
export const FIREBASE = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

// 2. Your school.
export const SCHOOL = 'Richmond Park Schools Sarajevo';

// 3. Who may make hunts: teachers who sign in with a Google account from this domain.
//    Change it in firestore.rules too (that is where it is really checked).
export const TEACHER_DOMAIN = 'rps.edu.ba';

// Where the site is published. Empty = work it out from the address bar (right for GitHub Pages).
export const SITE_URL = '';

export const LIMITS = {
  teams: 60,            // most teams in one game
  stops: 15,            // most puzzles in one hunt
  imageKB: 260          // pictures are made smaller until they fit
};
