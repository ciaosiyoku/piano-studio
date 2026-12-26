# Editing lessons and songs

After any change, run `node tests/check.js`. It checks beat counts, note names, song links, picture files and quiz answers.

## Songs

Songs live in `js/songs.js`.

```js
{ id: 'morning', title: 'Morning Steps', kind: 'Reading piece', level: 2, lesson: 8, bpm: 84,
  about: 'Only steps and repeated notes.', view: 'staff',
  rh: 'C4 D4 E4 F4|G4 G4 G4:2|...', lh: 'C3:4|...' }
```

- Notes are written `E4`, or `F#4` for a sharp. Middle C is `C4`.
- Add `:2` for two beats, `:.5` for half a beat. One beat is the default.
- `r` is a rest, `|` ends a measure, and `C3+E3+G3` is a chord.
- Every measure must add up to the time signature: four beats, or `beats: 3` for a waltz.
- `f` and `fl` map notes to finger numbers for the right and left hand.

Only add songs that are in the public domain or your own.

## Lessons

Lessons live in `js/lessons-1.js` (units 1 and 2) and `js/lessons-2.js` (units 3 and 4). Each has a title, goal, words, steps, home practice and teaching notes.

In steps, `p` is the full text, and `k` is the short version shown and read aloud to children aged 4 to 6.

| Step type | What it does | Main settings |
| --- | --- | --- |
| `card` | Explains one idea beside a picture | `p`, `k`, `v` |
| `quiz` | Multiple choice. Answers are shuffled | `q`, with `c` as the index of the right answer |
| `find` | Find the named keys | `targets`, `anyOct`, `plain` |
| `ear` | Listening questions | `kind`, `n` |
| `rhythm` | Tap a rhythm with the click | `pat`, `bpm`, `beats` |
| `read` | Play the note on the staff | `pool`, `n` |
| `chord` | Change between chords | `seq`, `inv` |
| `pattern` | Repeat a short pattern evenly | `order`, `reps`, `fingers` |
| `echo` | Copy a growing phrase | `notes`, `rounds` |
| `create` | Improvise and record | `secs`, `backing`, `only`, `scale` |
| `song` | Practice a song | `id`, `mode`, `hands`, `bpm` |
| `off` | An activity away from the screen | `secs`, `bpm` |
| `wiggle` | Call out fingers to wiggle | `n` |
| `piano` | Take the lesson to a real piano | `p`, `k`, `songs` |
| `concert` | Choose and perform pieces | `ids`, `pick` |

In rhythm patterns, `q` is a quarter note, `h` a half, `w` a whole, `e` a pair of eighths and `r` a one-beat rest.

## Sessions for ages 4 to 6

`js/extras.js` turns each lesson into short sessions.

- `FIRST` holds the eight hand-written sessions for lessons 1 and 2. Each has a title, steps, a note for the grown-up and something to do between sessions.
- Later lessons are split automatically. `adapt` shortens the steps, and `SKIP`, `ADD` and `EXTRA` swap out steps that don't suit small hands.
- `REAL` holds the piano step for the end of each lesson: full text, short text and songs.

## Duets

Add `duet: 'C3:2 G3:2|...'` to a right-hand song to give it a second part. Keep it to simple, low notes, because the partner may be a beginner too. Songs that already have a left hand use that.

## Review

`js/review.js` saves what went wrong and decides when it returns. Change `GAP` to alter the number of days. Quiz questions are found again by their exact text, so rewording a question drops it from the review list.

## Releasing a change

Change the version in `sw.js`, `js/app.js` and `CHANGELOG.md`. If you add a file, list it in `sw.js` too.
