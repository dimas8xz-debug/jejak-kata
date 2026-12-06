# Jejak Kata

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dimas8xz-debug/jejak-kata/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dimas8xz-debug/jejak-kata/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original Indonesian word game, built for the make.fun
**Build a Word Game People Want to Play** bounty. Guess a 5-letter
Indonesian word in 6 tries — every word comes with a cultural clue
about food, places, animals and traditions from across the archipelago.

Built for the [word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

## The wordplay

- **Tebak kata 5 huruf** — 6 chances, Wordle-style colours: green for the
  right letter in the right place, yellow for the right letter in the
  wrong place, grey for a letter that is not in the word.
- **Petunjuk budaya** — you never guess blind: every word comes with a
  clue (e.g. *"Kain bermotif khas Indonesia, diakui UNESCO"* → BATIK)
  and a fun fact when the round ends.
- **Buka Huruf** — spend 15 points to reveal one letter of the answer
  (max 2 per round). A real decision: points vs. certainty.
- **Jelajah pulau** — every solved word sails your boat to the next
  island: Jawa → Bali → Sumatra → Kalimantan → Sulawesi → Papua → Maluku.
  Streaks and fast solves earn bonus points.
- **107 kata jawaban** across food, culture, nature and daily life, plus
  a 163-word list of allowed guesses, so real Indonesian words are
  accepted and nonsense is turned away kindly.

## How to play

Serve the game locally, then open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Or hand it in like the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **Keyboard** — type letters, Enter to submit, Backspace to delete
- **On-screen keyboard** — tap the letters (touch friendly)
- **🔍 Buka Huruf** — reveal one letter (−15 points, max 2 per round)
- **📋 Bagikan Hasil** — copy your emoji grid to share
- **⛵ Pulau Berikutnya** — next word, next island
