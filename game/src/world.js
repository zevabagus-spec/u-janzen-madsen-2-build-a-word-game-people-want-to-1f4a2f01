// The game's rules and state, with no drawing and no browser in it: the word whose
// vowels were stolen, the purse of vowel coins, the guesses, the streak, the clock and
// the hearts. A guess either fits — one vowel unlocks every matching slot, like prising
// open every safe with the same key — or it costs a coin. The world never touches the
// screen; it reports what happened as bit flags so the caller can react.
import {
  COIN_BONUS,
  HEARTS,
  HINT_COST,
  MAX_STREAK_MULTIPLIER,
  POINTS_PER_VOWEL,
  ROUNDS,
  ROUND_SECONDS,
  START_COINS,
  VOWELS,
} from './config.js';
import { VOWEL_SET, dealWords } from './words.js';

export const EVENT_CORRECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_SOLVED = 4;
export const EVENT_FAILED = 8;
export const EVENT_OVER = 16;
export const EVENT_HINT = 32;

function hiddenCount(state) {
  let count = 0;
  for (let index = 0; index < state.word.length; index += 1) {
    if (!state.revealed[index]) count += 1;
  }
  return count;
}

export function createWorld(random) {
  const state = {
    dealt: [],
    round: 1,
    hearts: HEARTS,
    score: 0,
    coins: START_COINS,
    streak: 0,
    bestStreak: 0,
    timer: ROUND_SECONDS,
    word: '',
    category: '',
    revealed: [],
    correctGuesses: [],
    wrongGuesses: [],
    selected: 0,
    roundState: 'playing',
    failReason: '',
    gameOver: '',
    roundsSolved: 0,
    solvedWords: [],
    message: '',
    messageKind: '',
    messageAge: 99,
    lastGuess: '',
    lastGuessKind: '',
    lastGuessAge: 99,
  };

  function say(text, kind) {
    state.message = text;
    state.messageKind = kind;
    state.messageAge = 0;
  }

  function firstHidden() {
    for (let index = 0; index < state.word.length; index += 1) {
      if (!state.revealed[index]) return index;
    }
    return 0;
  }

  function setupRound() {
    const dealt = state.dealt[state.round - 1];
    state.word = dealt.word;
    state.category = dealt.category;
    state.revealed = [...dealt.word].map((letter) => !VOWEL_SET.has(letter));
    state.correctGuesses = [];
    state.wrongGuesses = [];
    state.coins = START_COINS;
    state.timer = ROUND_SECONDS;
    state.streak = 0;
    state.roundState = 'playing';
    state.failReason = '';
    state.selected = firstHidden();
    state.lastGuess = '';
    state.lastGuessAge = 99;
    say(`Round ${state.round}: a ${dealt.category} word. Its vowels were stolen — steal them back.`, 'info');
  }

  function reset() {
    state.dealt = dealWords(random, ROUNDS);
    state.round = 1;
    state.hearts = HEARTS;
    state.score = 0;
    state.bestStreak = 0;
    state.gameOver = '';
    state.roundsSolved = 0;
    state.solvedWords = [];
    setupRound();
  }

  function failRound(reason) {
    state.roundState = 'failed';
    state.failReason = reason;
    state.hearts -= 1;
    state.streak = 0;
    // A failed round shows the whole word, so the player sees what they missed.
    state.revealed = state.revealed.map(() => true);
    if (reason === 'broke') say('Out of coins — the vault stays shut. The word was ' + state.word + '.', 'wrong');
    else say('Time ran out — the word was ' + state.word + '.', 'wrong');
    if (state.hearts <= 0) {
      state.gameOver = 'lost';
      return EVENT_FAILED | EVENT_OVER;
    }
    return EVENT_FAILED;
  }

  function solveRound() {
    state.roundState = 'solved';
    const coinBonus = COIN_BONUS * state.coins;
    const timeBonus = Math.ceil(state.timer);
    state.score += coinBonus + timeBonus;
    state.roundsSolved += 1;
    state.solvedWords.push(state.word);
    say(`Cracked! ${state.word} — +${coinBonus} coins left, +${timeBonus} time.`, 'correct');
    if (state.round >= ROUNDS) {
      state.gameOver = 'won';
      return EVENT_SOLVED | EVENT_OVER;
    }
    return EVENT_SOLVED;
  }

  /**
   * Place a vowel. A vowel already tried costs nothing and changes nothing. A vowel
   * the word holds flips every matching slot at once and pays points times the
   * streak; a vowel it does not hold costs one coin and is struck through for the
   * round. Spending the last coin on a wrong vowel loses the round.
   */
  function guess(vowel) {
    if (state.roundState !== 'playing' || state.gameOver !== '') return 0;
    const letter = String(vowel).toUpperCase();
    if (!VOWELS.includes(letter)) return 0;
    if (state.correctGuesses.includes(letter) || state.wrongGuesses.includes(letter)) {
      say(`${letter} was already tried this round.`, 'info');
      return 0;
    }
    state.lastGuess = letter;
    state.lastGuessAge = 0;
    if (state.word.includes(letter)) {
      state.correctGuesses.push(letter);
      state.lastGuessKind = 'correct';
      for (let index = 0; index < state.word.length; index += 1) {
        if (state.word[index] === letter) state.revealed[index] = true;
      }
      // The selected tile just flipped: move the selection to a tile still hidden.
      if (state.revealed[state.selected]) state.selected = firstHidden();
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const multiplier = Math.min(state.streak, MAX_STREAK_MULTIPLIER);
      const points = POINTS_PER_VOWEL * multiplier;
      state.score += points;
      say(`${letter} fits! +${points}${multiplier > 1 ? ` (streak x${multiplier})` : ''}`, 'correct');
      if (hiddenCount(state) === 0) return EVENT_CORRECT | solveRound();
      return EVENT_CORRECT;
    }
    state.wrongGuesses.push(letter);
    state.lastGuessKind = 'wrong';
    state.streak = 0;
    state.coins -= 1;
    say(`No ${letter} here — a coin is gone. ${state.coins} left.`, 'wrong');
    if (state.coins <= 0) return EVENT_WRONG | failRound('broke');
    return EVENT_WRONG;
  }

  /**
   * Spend coins to reveal one hidden vowel, chosen at random. The streak is
   * untouched: a bought vowel is not a guessed one. Refused when the purse is too
   * light or nothing is left to reveal.
   */
  function hint() {
    if (state.roundState !== 'playing' || state.gameOver !== '') return 0;
    if (state.coins <= HINT_COST) {
      say(`A tip costs ${HINT_COST} coins — you hold ${state.coins}.`, 'info');
      return 0;
    }
    const hidden = [];
    for (let index = 0; index < state.word.length; index += 1) {
      if (!state.revealed[index] && !hidden.includes(state.word[index])) hidden.push(state.word[index]);
    }
    if (hidden.length === 0) return 0;
    const letter = hidden[Math.floor(random() * hidden.length)];
    state.coins -= HINT_COST;
    state.correctGuesses.push(letter);
    for (let index = 0; index < state.word.length; index += 1) {
      if (state.word[index] === letter) state.revealed[index] = true;
    }
    state.lastGuess = letter;
    state.lastGuessKind = 'correct';
    state.lastGuessAge = 0;
    say(`A tip reveals ${letter} — ${HINT_COST} coins.`, 'correct');
    if (hiddenCount(state) === 0) return EVENT_HINT | solveRound();
    return EVENT_HINT;
  }

  /** Move the selected tile to the next hidden slot left (-1) or right (1). */
  function selectSlot(direction) {
    const hidden = [];
    for (let index = 0; index < state.word.length; index += 1) {
      if (!state.revealed[index]) hidden.push(index);
    }
    if (hidden.length === 0) return;
    let at = hidden.indexOf(state.selected);
    if (at === -1) at = 0;
    else at = (at + direction + hidden.length) % hidden.length;
    state.selected = hidden[at];
  }

  /** Select a hidden tile directly (a click); a revealed tile is not selectable. */
  function selectSlotAt(index) {
    if (index >= 0 && index < state.word.length && !state.revealed[index]) state.selected = index;
  }

  /** Advance to the next round after a solved or failed one. False when the game is over. */
  function nextRound() {
    if (state.gameOver !== '' || state.roundState === 'playing') return false;
    if (state.round >= ROUNDS) return false;
    state.round += 1;
    setupRound();
    return true;
  }

  /** One fixed step: the clock runs down, and the feedback message ages out. */
  function step(dt) {
    state.messageAge += dt;
    state.lastGuessAge += dt;
    if (state.roundState !== 'playing' || state.gameOver !== '') return 0;
    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 0;
      return failRound('time');
    }
    return 0;
  }

  reset();
  return { state, reset, step, guess, hint, selectSlot, selectSlotAt, nextRound };
}
