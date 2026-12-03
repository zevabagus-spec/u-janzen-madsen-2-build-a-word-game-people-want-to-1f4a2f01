// The word vault: every word the game can steal the vowels from. Each word is an
// ordinary English word, 5 to 8 letters, holding at least two vowels (A, E, I, O, U),
// so a round is always a real deduction and never a single guess. Y counts as a
// consonant and is always shown. Words are grouped by category; the category is shown
// to the player as the one free clue. No proper nouns, no plurals that only add an S.

export const WORDS = [
  { category: 'ANIMAL', word: 'TIGER' },
  { category: 'ANIMAL', word: 'ELEPHANT' },
  { category: 'ANIMAL', word: 'GIRAFFE' },
  { category: 'ANIMAL', word: 'DOLPHIN' },
  { category: 'ANIMAL', word: 'PENGUIN' },
  { category: 'ANIMAL', word: 'OCTOPUS' },
  { category: 'ANIMAL', word: 'LEOPARD' },
  { category: 'ANIMAL', word: 'BUFFALO' },
  { category: 'ANIMAL', word: 'COYOTE' },
  { category: 'ANIMAL', word: 'FALCON' },
  { category: 'ANIMAL', word: 'JAGUAR' },
  { category: 'ANIMAL', word: 'MONKEY' },
  { category: 'ANIMAL', word: 'RABBIT' },
  { category: 'ANIMAL', word: 'TURTLE' },
  { category: 'ANIMAL', word: 'WALRUS' },
  { category: 'ANIMAL', word: 'ZEBRA' },
  { category: 'FOOD', word: 'BANANA' },
  { category: 'FOOD', word: 'CHEESE' },
  { category: 'FOOD', word: 'POTATO' },
  { category: 'FOOD', word: 'TOMATO' },
  { category: 'FOOD', word: 'CARROT' },
  { category: 'FOOD', word: 'BURGER' },
  { category: 'FOOD', word: 'PANCAKE' },
  { category: 'FOOD', word: 'POPCORN' },
  { category: 'FOOD', word: 'MUFFIN' },
  { category: 'FOOD', word: 'BISCUIT' },
  { category: 'FOOD', word: 'NOODLE' },
  { category: 'FOOD', word: 'PIZZA' },
  { category: 'FOOD', word: 'SALMON' },
  { category: 'FOOD', word: 'WALNUT' },
  { category: 'FOOD', word: 'ALMOND' },
  { category: 'FOOD', word: 'APRICOT' },
  { category: 'PLACE', word: 'LONDON' },
  { category: 'PLACE', word: 'PARIS' },
  { category: 'PLACE', word: 'BERLIN' },
  { category: 'PLACE', word: 'MADRID' },
  { category: 'PLACE', word: 'VIENNA' },
  { category: 'PLACE', word: 'LISBON' },
  { category: 'PLACE', word: 'CAIRO' },
  { category: 'PLACE', word: 'TOKYO' },
  { category: 'PLACE', word: 'NAIROBI' },
  { category: 'PLACE', word: 'DUBLIN' },
  { category: 'PLACE', word: 'BOSTON' },
  { category: 'PLACE', word: 'DENVER' },
  { category: 'PLACE', word: 'AUSTIN' },
  { category: 'PLACE', word: 'SEATTLE' },
  { category: 'PLACE', word: 'TORONTO' },
  { category: 'PLACE', word: 'CHICAGO' },
  { category: 'NATURE', word: 'FOREST' },
  { category: 'NATURE', word: 'RIVER' },
  { category: 'NATURE', word: 'OCEAN' },
  { category: 'NATURE', word: 'MEADOW' },
  { category: 'NATURE', word: 'DESERT' },
  { category: 'NATURE', word: 'ISLAND' },
  { category: 'NATURE', word: 'VOLCANO' },
  { category: 'NATURE', word: 'GLACIER' },
  { category: 'NATURE', word: 'SUNSET' },
  { category: 'NATURE', word: 'RAINBOW' },
  { category: 'NATURE', word: 'THUNDER' },
  { category: 'NATURE', word: 'FLOWER' },
  { category: 'NATURE', word: 'LEAVES' },
  { category: 'NATURE', word: 'MOUNTAIN' },
  { category: 'NATURE', word: 'CORAL' },
  { category: 'NATURE', word: 'PRAIRIE' },
  { category: 'THING', word: 'GUITAR' },
  { category: 'THING', word: 'PIANO' },
  { category: 'THING', word: 'ROCKET' },
  { category: 'THING', word: 'BRIDGE' },
  { category: 'THING', word: 'CASTLE' },
  { category: 'THING', word: 'LANTERN' },
  { category: 'THING', word: 'MIRROR' },
  { category: 'THING', word: 'CANDLE' },
  { category: 'THING', word: 'PENCIL' },
  { category: 'THING', word: 'ROBOT' },
  { category: 'THING', word: 'SADDLE' },
  { category: 'THING', word: 'HAMMOCK' },
  { category: 'THING', word: 'UMBRELLA' },
  { category: 'THING', word: 'WINDOW' },
  { category: 'THING', word: 'BUTTON' },
  { category: 'THING', word: 'ZIPPER' },
];

export const VOWEL_SET = new Set(['A', 'E', 'I', 'O', 'U']);

/** How long a round's word may be: round 1 is short, round 5 is long. */
export function lengthForRound(round) {
  if (round <= 1) return { min: 5, max: 5 };
  if (round === 2) return { min: 6, max: 6 };
  if (round === 3) return { min: 6, max: 7 };
  if (round === 4) return { min: 7, max: 7 };
  return { min: 7, max: 8 };
}

/**
 * Pick the words for one game: one word per round, matching that round's length,
 * never repeating a word in the same game, in a shuffled order.
 */
export function dealWords(random, rounds) {
  const used = new Set();
  const dealt = [];
  for (let round = 1; round <= rounds; round += 1) {
    const { min, max } = lengthForRound(round);
    const pool = WORDS.filter((entry) => !used.has(entry.word) && entry.word.length >= min && entry.word.length <= max);
    const pick = pool[Math.floor(random() * pool.length)];
    used.add(pick.word);
    dealt.push(pick);
  }
  return dealt;
}
