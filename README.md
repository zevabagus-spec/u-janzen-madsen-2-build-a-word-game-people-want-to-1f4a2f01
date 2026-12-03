# Vowel Heist

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zevabagus-spec/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zevabagus-spec/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Vowel Heist — a word game with a twist: somebody stole the vowels. A word is shown with its consonants in place and its vowels missing, and you steal them back with a purse of vowel coins. One vowel that fits flips every matching slot at once and pays points times your streak; one that does not fit costs a coin, and a broke purse loses the round. Five rounds, three hearts, sixty seconds a round, eighty words across animals, food, places, nature and things.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: every file the game loads sits under `game/`.

Staged screenshot scenes (seeded, deterministic) live behind `?shot=start|play|end&seed=7`, as listed in `shots.json`.

## How to play

- The category is the one free clue. Consonants are shown; vowels are hidden as `?` tiles.
- Pick a tile with `←` `→` or a click, then place a vowel with `A` `E` `I` `O` `U` or by clicking its button.
- A vowel that fits flips every slot holding it, pays 10 points times the streak (up to x5), and costs nothing. A wrong vowel costs one coin, is struck through for the round, and resets the streak.
- `H` buys a tip for 3 coins: it reveals one hidden vowel. A solved round pays a bonus of 5 points per unspent coin plus 1 point per second left on the clock.
- Run out of coins, or let the 60-second clock hit zero, and the round is lost — a heart is gone and the word is revealed. Lose all three hearts, or finish all five rounds, and the game ends.

## The approach

Most word games ask you to find a word. Vowel Heist asks you to *buy it back*: the twist is that vowels are a currency, not just letters. That one change drives every decision — a guess is a bet, a wrong guess is a visible loss, a streak is worth protecting, and a tip is a real trade-off against the end-of-round coin bonus. The deduction is genuine: with the consonants and the category in front of you, English spelling narrows each hidden vowel to one or two candidates, and a single vowel often unlocks two or three tiles at once.

The game is deliberately small and complete: one screen of play, one purse, one clock, five rounds. The code is split by job so each file does one thing — `words.js` holds the vault and deals the rounds, `world.js` holds the rules and the state, `render.js` only draws, `input.js` only listens, `shots.js` stages the screenshots by playing the real rules forward, and `main.js` only boots the loop. The screenshots are real renders of the game: the cover shows the how-to-play panel over a board mid-heist, the second shows a round in progress with a struck-through wrong vowel and the score climbing, the third shows the end of a game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pkrtjm47&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
