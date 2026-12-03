// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot, so the frame is what a
// real game looks like and the same seed always gives the same frame. The autopilot
// knows nothing the player could not work out: it tries vowels in a fixed order, gets
// some wrong, and keeps the ones that fit.
import { VOWELS } from './config.js';
import { VOWEL_SET } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The distinct vowels of a word, in the order they first appear in it. */
function vowelsInWord(word) {
  const found = [];
  for (const letter of word) {
    if (VOWEL_SET.has(letter) && !found.includes(letter)) found.push(letter);
  }
  return found;
}

function hiddenTiles(state) {
  let count = 0;
  for (let index = 0; index < state.word.length; index += 1) {
    if (!state.revealed[index]) count += 1;
  }
  return count;
}

/** One wrong guess: the first vowel (in A E I O U order) the word does not hold. */
function guessWrong(world) {
  for (const vowel of VOWELS) {
    if (!world.state.word.includes(vowel)) {
      world.guess(vowel);
      return;
    }
  }
}

/**
 * Play one round part-way: one wrong vowel, then the fitting vowels in word order
 * until a single hidden tile is left. If the round is solved first (a word with one
 * distinct vowel), move on and try again in the next round.
 */
function playMidRound(world) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    guessWrong(world);
    for (const vowel of vowelsInWord(world.state.word)) {
      if (hiddenTiles(world.state) <= 1) return true;
      world.guess(vowel);
      if (world.state.roundState !== 'playing') break;
    }
    if (world.state.roundState === 'playing' && hiddenTiles(world.state) <= 1) return true;
    if (world.state.roundState !== 'playing') {
      if (!world.nextRound()) return false;
    }
  }
  return world.state.roundState === 'playing';
}

/** Play a whole round to its end by trying every vowel, in word order. */
function playFullRound(world) {
  for (const vowel of vowelsInWord(world.state.word)) {
    world.guess(vowel);
    if (world.state.roundState !== 'playing') return;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // The cover: the title panel over a board one vowel into its first heist.
    const first = vowelsInWord(world.state.word)[0];
    if (first) world.guess(first);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playMidRound(world);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let round = 0; round < 12 && world.state.gameOver === ''; round += 1) {
    playFullRound(world);
    if (world.state.gameOver !== '') break;
    if (!world.nextRound()) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
