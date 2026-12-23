# Setup (once, about 15 minutes)

You need a Google account and this repository. The free Firebase plan is enough.

## 1. Make the database

1. Open <https://console.firebase.google.com> and choose **Create a project**. Name it for example `rps-escape-hunt`. Google Analytics is not needed.
   Use a new project. The rules below would replace the rules of a project that already runs another game.
2. **Authentication > Get started > Sign-in method**: turn on **Google** (for teachers) and **Anonymous** (for students).
3. **Firestore Database > Create database**. Choose a location in Europe (for example `eur3`) and **production mode**.
4. **Firestore Database > Rules**: delete what is there, paste the whole file [`firestore.rules`](../firestore.rules), press **Publish**.

## 2. Connect the site

1. Firebase: **Project settings** (gear) **> General > Your apps > Web** (`</>`). Give it a name and register it.
2. Firebase shows a block `firebaseConfig`. Copy its values into `FIREBASE` in [`js/config.js`](../js/config.js) and commit.
3. The config is not a password. The rules decide who may do what.

## 3. Put the site online

1. GitHub: **Settings > Pages > Deploy from a branch**, branch `main`, folder `/ (root)`. On the free GitHub plan the repository must be **public** for this. There are no answers or names in it.
2. After a minute the site is at `https://YOUR-NAME.github.io/escape-hunt-maker/maker.html`.
3. Firebase: **Authentication > Settings > Authorized domains > Add domain**: `YOUR-NAME.github.io`. Without this, teachers cannot sign in.

## 4. Who may make hunts

- Everybody who signs in with an address ending in `rps.edu.ba`.
- Another school? Change `TEACHER_DOMAIN` in `js/config.js` **and** the line with `rps[.]edu[.]ba` in `firestore.rules`, then publish the rules again.
- One extra person: Firestore > **Start collection** `teachers` > document id = their email in small letters. The document can be empty.

## 5. Test with real phones

1. Open `maker.html`, sign in, take **Lights Out**, press **Launch**.
2. Open **Big screen** on another screen. Join with two phones, one of them on mobile data.
3. Print one QR card and scan it. Finish one puzzle, give one wrong answer, take one hint.
4. End the game and look at **Results**. Then delete the game on the first page.

**Print the QR cards only after the site has its final address.** The address is inside the QR code.

## Limits of the free plan

Firebase allows 50,000 reads and 20,000 writes a day. In the tests, launching a 25-team, 9-puzzle hunt takes about 1,130 writes, and one team that plays it to the end with one mistake at every puzzle uses about 75 writes. A phone listens only to its own team, so more teams do not make the others more expensive. The big screen and your own page read one record each time a team moves. A 25-team day is far below the limit. If you plan several big games on one day, look at **Firestore > Usage** once. Each photo from a photo mission takes up to about 300 KB of the free 1 GB, and is deleted together with the game.

## If something does not work

| What you see | Do this |
|---|---|
| "This account cannot make hunts" | Sign in with the school address, or add the email to `teachers` |
| The sign-in window closes at once | Add the site to **Authorized domains** (step 3) |
| "The game was not made" | Publish `firestore.rules` again and check that you pasted all of it |
| Phones say "Not connected" | Turn on **Anonymous** sign-in (step 1) |
| A scanned card opens "Join a hunt" | That phone is not in a team yet, or the link opened inside another app. Open it in the phone's normal browser |
