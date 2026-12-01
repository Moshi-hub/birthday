/* =====================================================================
   BEBI BIRTHDAY APP: all personal content lives in this one file.
   Edit the text, photos and songs here. No other file needs editing.

   Tokens you can use inside any text:
     {her}   becomes herName
     {you}   becomes yourName
     {guide} becomes guide.name
   ===================================================================== */
window.BEBI_CONFIG = {
  isSample: false,

  herName: "Bebi",
  yourName: "",   // optional. If you fill it in, it is signed under the letter. Leave empty to hide it.

  /* ---------- Guide character (the little chibi who talks to her) ---------- */
  guide: {
    enabled: true,         // false removes the guide completely
    name: "Clove",
    image: "images/guide.png", // your artwork. Set to "" to use the built-in chibi instead

    // What the guide says. A list of lines is used in turn, so she doesn't hear the same one twice in a row.
    lines: {
      welcome: [
        "Psst! I'm {guide}, your mission guide. This mission is only for {her}. Are you her?"
      ],
      welcomeDodge: [
        "Ooh, it ran away!",
        "Careful, that one's slippery.",
        "Maybe just press Yes?"
      ],
      welcomeGiveUp: ["I knew it. Come on in, bebi!"],

      quiz: ["Security check! Answer like only {her} would."],
      quizRight: ["Correct!", "That's the one!", "You really know us.", "Right again!", "Yes! Last one done."],
      quizWrong: ["Hmm, that's not what I have on file.", "Not quite. Try again?", "Are you sure you're {her}?"],

      confirm: ["Identity confirmed. Welcome, {her}! Your missions are ready."],

      aim: ["Warm up first! No moving, just aim. Tap the targets before they fade."],
      aimPass: ["Sharp aim! That was clean."],
      aimFail: ["So close! Shake out your hands and go again."],

      memory: ["Match every pair. Each one is a little piece of us."],
      memoryMatch: ["Got it!", "Nice one!", "A perfect pair.", "You remember everything."],
      memoryMiss: "{moves} moves so far. Take your time!",
      memoryWin: ["Every pair found! Your memory is perfect."],

      sudoku: ["Puzzle time! Fill every row, column and box with 1 to 9. No number repeats."],
      sudokuWin: ["Solved! You're so smart."],
      crossmath: ["Cross math! Put the numbers into the empty squares so every row and column adds up."],
      crossmathBad: ["Hmm, one of those sums is off.", "Close! Check the signs."],
      crossmathWin: ["Every sum works! Nice one."],
      words: ["Word time! Make words from the tiles. Long words and rare letters score more."],
      wordsFound: ["Nice word!", "Good one!", "Ooh, that scores!", "You're good at this."],
      wordsBad: ["Hmm, I don't know that one.", "That's not in my word list. Try another!"],
      wordsRepeat: ["You already found that one."],
      wordsBingo: ["WOW, every tile! That's a big one!"],
      wordsRound: ["Round done! New tiles coming up."],
      wordsWin: ["You're a word wizard!"],
      puzzleHint: ["Here's a little help.", "Psst, take this one."],

      archives: ["These are our moments. Tap each photo to open it."],
      archivesOpen: ["Aww, I love this one.", "Remember that day?", "So many good memories.", "This one is special."],
      archivesDone: ["That's all of them! Ready for the best part?"],

      finale: ["Make a wish, {her}! Then blow out the candles."],
      finaleOut: "{left} to go. Keep blowing!",
      finaleDone: ["Happy birthday, {her}! I hope your wish comes true."],

      letter: ["Someone wrote you a letter. Tap the envelope."],
      letterOpen: ["Take your time reading."],
      letterDone: ["That came straight from the heart. One more surprise left."],

      music: ["Last mission: songs, just for you. Press play."],
      musicPlay: ["Enjoy the show!"],
      musicError: ["Oops, the song didn't load. Try refreshing the page!"]
    },

    // What she says when tapped. Add or remove lines freely.
    tips: {
      default: ["I'm right here if you need me.", "You're doing great, {her}."],
      welcome: ["Just press Yes. The other button is a trick."],
      quiz: [
        "Type your answer and press Answer. Spelling doesn't have to be perfect.",
        "Stuck? After a couple of misses I'll give you a hint."
      ],
      aim: ["Click or tap the targets before they fade. Hearts are worth extra."],
      memory: ["Flip two cards at a time. If they match, they stay."],
      sudoku: [
        "Tap a square, then tap a number. Red means a number repeats in its row, column or box.",
        "Stuck? Press Hint and I'll fill one in. You can also skip this one."
      ],
      crossmath: [
        "Tap a number below to drop it in the next empty square. Tap a square to take it back.",
        "Each row reads left to right and each column reads top to bottom, like a sum."
      ],
      words: [
        "Tap tiles to build a word, then press Submit. Words need at least 3 letters.",
        "Stuck? Press Hint and I'll show you the start of a word."
      ],
      archives: ["Tap each photo to open it. The next mission unlocks when they're all open."],
      finale: ["Tap each candle to blow it out, or use the microphone button and really blow."],
      letter: ["Tap the envelope. Press Show it all if you want to read faster."],
      music: ["Press the big play button. Turn your volume up!"]
    }
  },

  /* ---------- Screen 1: welcome ---------- */
  welcome: {
    title: "Are you my bebi?",
    subtitle: "This mission is for one person only. Confirm who you are.",
    yesLabel: "Yes",
    noLabel: "No",
    dodgesBeforeGiveUp: 6,
    giveUpLabel: "Fine, yes",
    noTaunts: [
      "That button seems broken.",
      "Nope. Try again.",
      "Are you sure about that?",
      "The No button is on break.",
      "Bebi...",
      "Last chance to pick the right one."
    ]
  },

  /* ---------- Screen 2: identity check ---------- */
  quiz: {
    title: "Prove it",
    subtitle: "Only my bebi knows these.",
    revealAfter: 4,        // wrong tries before the guide gives the "reveal" clue
    shuffleOptions: true,  // only matters for multiple-choice questions
    rightMsgs: ["Correct. Only my bebi knows that.", "Okay, you're good.", "Nice. Next one."],
    wrongMsgs: ["Wrong. Intruder?", "Not quite. Try again.", "Hmm, suspicious."],

    // TYPED question:   { q, accept: [...], hint, reveal, right }
    //   accept   every answer that counts. Capitals, spaces, punctuation and one small typo are ignored,
    //            and an answer inside a longer sentence still counts ("every 23rd of the month").
    //   hint     shown after 2 wrong tries.   reveal   shown after {revealAfter} wrong tries.
    //   right    optional message for a correct answer.
    // MULTIPLE-CHOICE question:   { q, options: [...], answer: 0, hint }   (answer = position of the right option, from 0)
    questions: [
      {
        q: "What do I call you?",
        accept: ["bebi", "bebe"],
        hint: "It's in the title of this mission.",
        reveal: "It starts with a B."
      },
      {
        q: "What is the date of our duo monthsary?",
        accept: ["23", "23rd", "every 23", "every 23rd", "twenty third", "twenty three"],
        hint: "It's the same day every month.",
        reveal: "It's a number in the twenties."
      },
      {
        q: "What is your favorite fast food restaurant?",
        accept: ["jabi", "jollibee"],
        hint: "Think red, yellow, and a bee.",
        reveal: "It starts with a J.",
        right: "Jabi or Jollibee, both count."
      },
      {
        q: "What app did we meet on?",
        accept: ["pop up", "popup"],
        hint: "Two short words. One of them is \"up\".",
        reveal: "It starts with a P."
      },
      {
        q: "What game do we love to play together?",
        accept: ["valorant", "valo"],
        hint: "Look at the crosshair on the first screen.",
        reveal: "It starts with a V."
      }
    ]
  },

  /* ---------- Screen 3: access granted ---------- */
  confirm: {
    scanTexts: ["Checking fingerprints", "Matching your smile", "Verifying bebi status"],
    title: "You are indeed my bebi!",
    subtitle: "Identity confirmed. Your mission is ready."
  },

  /* ---------- Screen 4: aim training ---------- */
  aim: {
    duration: 30,        // seconds
    passHits: 12,        // hits needed to pass
    maxTargets: 3,       // targets on screen at once
    spawnEvery: 0.55,    // seconds between new targets
    targetLife: 2.1,     // seconds before a target fades
    heartChance: 0.12,   // chance a target is a bonus heart
    speedMin: 40,        // target drift speed
    speedMax: 120,
    briefTitle: "Feet planted. Eyes up.",
    brief: [
      "No movement. You can't walk or strafe, you can only aim.",
      "Click or tap a target before it fades.",
      "Hearts are worth extra.",
      "Hit {hits} targets in {secs} seconds to pass."
    ],
    rankNames: ["Rookie cupid", "Sharpshooter", "Heartbreaker", "Legendary bebi"]
  },

  /* ---------- Screen 5: memory match ---------- */
  memory: {
    title: "Memory match",
    subtitle: "Flip two cards at a time. Every pair is something that's ours.",
    // 6 to 10 pairs. icon is an emoji. For a photo, add image: "images/pair1.jpg".
    // label shows when she matches the pair.
    pairs: [
      { icon: "💗", label: "Us, always" },
      { icon: "🎸", label: "Songs I play for you" },
      { icon: "🎮", label: "Duo queue nights" },
      { icon: "📱", label: "Where we met: Pop Up" },
      { icon: "🍗", label: "Jollibee (or Jabi!)" },
      { icon: "🎧", label: "Your lobby stories" },
      { icon: "🎬", label: "Movies on Discord" },
      { icon: "📅", label: "Every 23rd, our monthsary" }
    ]
  },

  /* ---------- Screens 6 to 8: puzzle corner (each one can be skipped) ---------- */
  sudoku: {
    subtitle: "Fill every row, column and box with the numbers 1 to 9. No number repeats.",
    clues: 42            // numbers already filled in. More is easier (try 46), fewer is harder (try 36)
  },
  crossmath: {
    subtitle: "Put the numbers from the tray into the empty squares so every row and every column is a true sum.",
    maxNumber: 99,                 // biggest number in a puzzle
    operators: ["+", "-", "*"],    // add "/" for division
    blanks: 5                      // empty squares (3 to 7). More is harder
  },
  words: {
    subtitle: "Build words from the tiles. Longer words and rare letters score more. Use every tile for a big bonus.",
    rounds: 3,           // how many sets of tiles
    target: 40,          // points needed to finish a round
    bingo: 50            // bonus for using every tile in one word
  },

  /* ---------- Screen 9: memory archives ---------- */
  archives: {
    title: "Memory archives",
    subtitle: "Tap each photo to open it.",
    // date: a date or a short tag shown above the title. Leave "" to hide it.
    // image: a file in the images/ folder. If it is missing, the emoji shows instead.
    // pos: which part of the picture to show in the small card (x% y%). The full picture shows when opened.
    items: [
      {
        date: "Pop Up",
        title: "The day we met",
        text: "This is where we meet and I am grateful that I meet you there and chatted with you",
        image: "images/popup.jpg",
        pos: "50% 12%",
        emoji: "📱"
      },
      {
        date: "Valorant lobby",
        title: "Our first game",
        text: "This is the game we played and we have been closer to each other in everytime i joined into your lobby its lovely because you have some story or interesting say about your life or about what happned to you and i cherish those lobby moments with you",
        image: "images/lobby.jpg",
        pos: "55% 50%",
        emoji: "🎮"
      },
      {
        date: "Skirmish",
        title: "The silly nights",
        text: "This is where we usually play I teaches you how to strafe and we have fun and sometimes this is where you tampo saken and I will chase you and sometimes chika house naten where you will have a story to say and its pretty cute",
        image: "images/skirmish.jpg",
        pos: "50% 50%",
        emoji: "🌙"
      },
      {
        date: "Discord",
        title: "A date I won't forget",
        text: "This is where we hang out then watch movie together or I hear you say stories and its fun to listen to you",
        image: "images/discord.jpg",
        pos: "50% 50%",
        emoji: "🎧"
      },
      {
        date: "Your birthday",
        title: "Today",
        text: "Hello bebi happy birthday I love you so much mwah mwah mwah and I wish that you achieve all your wishes in life. Be happy and healthy and I'm always here for my bebi and I hope you enjoy this little gift because when you said that everytime in your birthday like its not special. I did this just for you to make it a little bit special even its not a lot.",
        image: "images/bebi5.jpg",
        pos: "50% 25%",
        emoji: "🎂"
      }
    ]
  },

  /* ---------- Screen 10: birthday finale ---------- */
  finale: {
    candles: 5,          // 1 to 9. Use her age if it's 9 or under, or just pick a number you like.
    blowThreshold: 0.22, // microphone sensitivity. Lower is more sensitive.
    wishTitle: "Make a wish",
    wishLine: "Tap each candle to blow it out, or use the mic and really blow.",
    doneTitle: "Happy birthday, {her}!",
    doneLine: "I hope this year is as good as you are.",
    // The photos hanging above the cake. Tap one to see it bigger. Remove a line to remove a photo.
    // pos: which part to show in the small frame (x% y%).
    photos: [
      { src: "images/bebi1.jpg", pos: "50% 30%" },
      { src: "images/bebi2.jpg", pos: "50% 30%" },
      { src: "images/bebi3.jpg", pos: "50% 35%" },
      { src: "images/bebi4.jpg", pos: "50% 30%" },
      { src: "images/valo.jpg", pos: "50% 40%" }
    ]
  },

  /* ---------- Screen 11: personal letter ---------- */
  letter: {
    greeting: "",        // optional line above the letter, for example "Dear {her},"
    paragraphs: [
      "Hello and happy birthday to my beautiful bebi I love you so much I wish I was there celebrating your birthday with you but I am not so I did this for you bebi ko.",
      "I made this to make your day a little bit special. So I am grateful na nakilala kita, nakausap kita, and I hope that you will be happy on your birthday ngayon.",
      "I love you so much bebi ko alam mo yan and I am here and always here sa ups and downs mo and kaya ngayon I did this and kasangkot ko pala si jara dito thanks kay jara NYAHHAH anyways be happy, be healthy and don't forget god bebi.",
      "We are always here for you when you need us and thankful kame because we have you and you are a good person with a good heart so you deserve something like this thats why I am always soft sayo because I love you and I know that you have a good and a big heart anyways happy birthday ulit bebi ko I love you"
    ],
    signoff: "",         // optional, for example "Forever yours,"
    signature: "{you}"   // shows your name if yourName is filled in
  },

  /* ---------- Screen 12: guitar performance ---------- */
  music: {
    heading: "Songs for you",
    subtitle: "Recorded just for you. Press play.",
    // Put your recordings in the audio/ folder. Add more objects for more songs.
    // Optional: cover: "images/cover.jpg" on a track shows a picture on the record.
    tracks: [
      { title: "Pag-ibig", subtitle: "Guitar and voice", src: "audio/pagibig.m4a" },
      { title: "Paraluman", subtitle: "Guitar and voice", src: "audio/paraluman.m4a" },
      { title: "Pangarap Lang Kita", subtitle: "Guitar and voice", src: "audio/pangarap-lang-kita.m4a" }
    ],
    outro: "Happy birthday, {her}. I love you."
  }
};
