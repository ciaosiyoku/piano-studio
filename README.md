# Piano Studio: Learn Piano

Learn piano with interactive lessons for children, adults and small groups. It runs in any modern browser and installs on phones, tablets and computers. There are no accounts, no ads and no tracking.

**Open the app: https://ciaosiyoku.github.io/piano-studio/**

## Install it

Open the link above on the device you want to use, then follow the steps for that device. Once it has loaded, the app also works without internet.

### iPhone and iPad

1. Open the link in **Safari**.
2. Tap the **Share** button, a square with an arrow pointing up. If you don't see it, tap the three dots by the address bar first, then **Share**.
3. Scroll down and tap **Add to Home Screen**. You may need to tap **View More** to see it.
4. Leave **Open as Web App** switched on, if it is shown, and tap **Add**.
5. Open **Piano Studio** from its new icon, and create the learner there. The installed app keeps its own progress, separate from Safari.

### Android phone and tablet

1. Open the link in **Chrome**.
2. Tap the **three dots** at the top right.
3. Tap **Add to Home screen**, then **Install app**.
4. Confirm with **Install**.
5. Open **Piano Studio** from its new icon.

In other Android browsers, look for **Install** or **Add to Home screen** in the menu.

### Mac and Windows

In Chrome or Edge, open the link and click the install icon in the address bar. In Safari on a Mac, choose **File**, then **Add to Dock**.

### Use it without hosting

Download this repository, unzip it and open `index.html`. Everything works except installing.

### Updates

The installed app updates itself. Open it while online and it saves the new version, then offers it or uses it the next time you open the app. **Settings** shows the version number.

## What's inside

- **24 lessons in four units**, with 198 steps: explanations, key finding, listening, rhythm, reading, chords, songs, recording and quizzes. Four of the lessons are concerts, and every lesson ends with something to play on your real piano.
- **A separate path for ages 4 to 6.** Every lesson is split into 10 to 15 minute sessions, one a day, with a clear stopping point and a note for the grown-up. Lessons 1 and 2 follow the First month plan in the printed guide.
- **Playing together.** Every right-hand tune has an easy second part, played by the app or by a second person on the same screen.
- **Brush up.** Notes, rhythms, chords, questions and measures that go wrong come back after 1, 3, 7 and 16 days.
- **21 songs and practice pieces**, each with three ways to practice: listen, step by step (the piano waits for you) and in time (scored against the beat). You can slow a piece down, practice one hand, repeat chosen measures, and switch between colored blocks and sheet music.
- **Six games** with three levels each: Key hunt, Note reader, Ear trainer, Rhythm tapper, Echo and Chord changes.
- **Reasons to come back**: a short plan each day, a weekly goal that allows rest days, badges, new piano sounds to unlock, and a tune of your own that grows by one note with every lesson.
- **Several learners** on one device, each with their own progress. The setting for ages 4 to 6 uses short text, reads it aloud and suggests stopping after one new session a day.
- **Teaching notes** for every lesson: what to say, how to adapt it and what to do if someone struggles.
- **Your own piano**: play on the screen, on computer keys, on a MIDI keyboard, or on a real piano through the microphone.

## Playing with a real piano

| Method | How | Limits |
| --- | --- | --- |
| Touch or mouse | Play the keys on the screen | None |
| Computer keyboard | A to K are the white keys. W, E, T, Y and U are the black keys | One octave |
| Microphone | Choose **Use my microphone** on a song, game or Free play page | One note at a time. A quiet room helps |
| MIDI keyboard | Connect by USB and choose **Connect MIDI** | Works in Chrome and Edge on computers and Android. Safari doesn't support it, so use the microphone on iPhone and iPad |

## Privacy

Names, progress and recordings stay in the browser on that device. Nothing is sent anywhere. The microphone is used only to work out which note is playing, and its sound is never recorded or stored.

Clearing browser data erases progress. Use **Settings > Save a backup** first, and **Restore a backup** to move a learner to another device. Backup files contain the learners' names, so keep them private.

## Recordings

`audio/` holds piano recordings of the six pieces written for this course. The printed guide links to them. They were made with samples from the Salamander Grand Piano by Alexander Holm, used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## For developers

Plain HTML, CSS and JavaScript, with no build step and no dependencies.

```
index.html              page shell
css/styles.css          all styles
js/theory.js            note names and chords
js/songs.js             song data
js/lessons-1.js, -2.js  lesson content
js/extras.js            sessions for ages 4 to 6, piano steps
js/audio.js             sound, MIDI and pitch detection
js/piano.js             on-screen piano
js/notation.js          sheet music and diagrams
js/review.js            brings mistakes back later
js/player.js            song player
js/activities.js        interactive step types
js/store.js             learners and progress
js/app.js               screens and navigation
sw.js                   offline support
tests/check.js          content checks
```

Run the checks with Node 18 or later:

```bash
node tests/check.js
```

To run it locally with offline support turned off, open `index.html`, or serve the folder with `python3 -m http.server`.

See [docs/CONTENT.md](docs/CONTENT.md) to add or change lessons and songs, and [CHANGELOG.md](CHANGELOG.md) for versions.

### Publishing changes

Commit and push to `main`. GitHub Pages updates the site within a few minutes, and installed apps pick up the change the second time they are opened. If you add, rename or remove a file, update the list and `VERSION` in `sw.js` too.

## Good to know

This is a beginner course and not a substitute for a teacher at higher levels. Playing should never hurt. If there is pain, tingling or numbness, stop and rest, and see a doctor if it keeps coming back.

## Licence

The code, lessons, original pieces and pictures are released under the [MIT License](LICENSE). You may use, change and share them, including commercially, as long as you keep the copyright notice.

The fonts Figtree, Bricolage Grotesque and Noto Music are under the SIL Open Font License. See [fonts/LICENSES.txt](fonts/LICENSES.txt). The traditional songs and the melodies by Beethoven and Pierpont are in the public domain.
