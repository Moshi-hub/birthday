# Bebi Birthday App

A pink and purple, Valorant-flavored birthday mini-game. Plain HTML, CSS and JavaScript. No build step, no dependencies. You can open `index.html` directly, or put the folder on any web host.

**The flow:** Are you my bebi? → identity quiz → access granted (Clove) → aim training → memory match → **Sudoku** → **Cross math** → **Word tiles** → memory archives → birthday cake (with photos hanging above it) → letter → songs.

The three puzzles are all optional: each one has a "Skip this one" link, so she never gets stuck.

## 1. Make it yours (everything is in `js/config.js`)

Open `js/config.js`. It is the only file you need to edit. Every section is labeled.

| What | Where in `config.js` |
| --- | --- |
| Her name and yours | `herName`, `yourName` (leave `yourName` empty to hide the signature) |
| Quiz questions only you two know | `quiz.questions`. List every accepted answer. Capitals, spaces, punctuation and one small typo are ignored. |
| The guide (name, lines, tap tips) | `guide` (currently **Clove**, using `images/guide.png`) |
| Aim training difficulty | `aim` |
| Memory cards | `memory.pairs` |
| Sudoku, cross math, word tiles | `sudoku`, `crossmath`, `words` (difficulty, number of rounds, goal score) |
| Archive photos and messages | `archives.items` (`title`, `date` tag, `image`, `text`) |
| Photos hanging above the cake | `finale.photos` |
| Number of candles | `finale.candles` |
| The letter | `letter.paragraphs` |
| The songs | `music.tracks` |

Use `{her}`, `{you}` and `{guide}` inside any text to insert the names.

Your wording is used exactly as you typed it, including spelling. To fix a typo, edit the text in `config.js`.

## 2. Files

```
images/guide.png                     Clove (your artwork)
images/popup.jpg  lobby.jpg  skirmish.jpg  discord.jpg  bebi5.jpg    archive photos
images/bebi1.jpg ... bebi4.jpg  valo.jpg                              photos above the cake
audio/pagibig.m4a  paraluman.m4a  pangarap-lang-kita.m4a            your songs
```

- Photos were resized to be light (about 20 to 200 KB each) and stripped of hidden data such as location.
- The mp4 files you sent were audio over a black screen, so only the sound was kept (m4a). That makes the whole folder much smaller.
- If a photo is missing, the app shows an emoji instead, so nothing breaks.

## 3. Test it

Double-click `index.html`, or run `python3 -m http.server` in this folder and open `http://localhost:8000`.

Add `?dev=1` to the address to get a screen-jump bar. Remove it before you send her anything.

The candle-blowing microphone only works on `https://` pages. Tapping the candles always works.

## 4. Sending it

- **Local / as a file:** zip the folder and send it. She opens `index.html`. The fonts come from Google Fonts, so with no internet it falls back to plain fonts (everything still works).
- **GitHub Pages:** works as-is. Note that a free account needs a public repository, so anyone with the link can see her photos and the letter. Use a hard-to-guess repo name, or keep it as a zip.

## 5. What was tested

At phone size (390 px) and desktop (1280 px): every screen, no script errors, no sideways scrolling.

- Sudoku: 42 given numbers, exactly one solution every time, wrong numbers turn red, solving shows the win screen.
- Cross math: every puzzle is solvable, wrong sums are flagged, solving shows the win screen.
- Word tiles: three rounds (the last is always BIRTHDAY), valid and invalid words, hints, bingo bonus, every word list checked.
- Archives: all five cards open with the photo and your message, and fit on a phone screen.
- Cake: candles, photos drop in, tap a photo to see it bigger.
- Letter: text matches your message exactly. Songs: all three play and switch.

Not tested here: the real microphone, and how it looks on your own phone.

## Files

```
index.html          all screens
css/style.css       theme and layout
css/extras.css      pop-up, cake photos, Sudoku, cross math, word tiles
js/config.js        your content (edit this one)
js/core.js          routing, sound effects, confetti
js/flow.js          welcome, quiz, access granted
js/aim.js           aim training
js/memory.js        memory match
js/sudoku.js        Sudoku
js/crossmath.js     cross math
js/words.js         word tiles
js/wordlist.js      word lists for the word tiles
js/archives.js      memory archives
js/viewer.js        pop-up for messages and photos
js/finale.js        cake, candles, photos, balloons
js/letter.js        letter
js/music.js         music player
js/guide.js         the guide (lines come from config.js)
js/main.js          startup
```
