// Vowel Heist — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The theme is a night-time vault heist: deep teal walls, gold coins,
// green for a vowel that fits, red for one that does not.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many rounds make one game, and how many failed rounds end it early. */
export const ROUNDS = 5;
export const HEARTS = 3;

/** Vowel coins handed out at the start of each round, and what a hint costs. Four coins
 * is deliberate: a word holds at most four wrong vowels, so a careless round can go
 * broke on wrong guesses alone, and one tip (3 coins) leaves a single coin in hand. */
export const START_COINS = 4;
export const HINT_COST = 3;

/** Seconds on the clock for one round; the round is lost when it hits zero. */
export const ROUND_SECONDS = 60;

/** Points for a correct vowel, multiplied by the current streak (capped below). */
export const POINTS_PER_VOWEL = 10;
export const MAX_STREAK_MULTIPLIER = 5;

/** End-of-round bonus: this many points per unspent coin, plus one per second left. */
export const COIN_BONUS = 5;

/** The five vowels a player can place. Y is a consonant here and always shown. */
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

/** Tile and button geometry, in logical pixels. */
export const TILE = { size: 84, gap: 12, y: 300 };
export const VOWEL_BUTTON = { width: 92, height: 92, gap: 16, y: 470 };

export const PALETTE = {
  backdrop: '#0d1b1e',
  wall: '#12262b',
  floor: '#0a1417',
  panel: '#17333a',
  panelEdge: '#2a5a63',
  gold: '#f2c94c',
  goldDim: '#8a7433',
  text: '#eef6f3',
  muted: '#93a8a3',
  correct: '#3fbf7a',
  wrong: '#e5534b',
  tile: '#1e4048',
  tileHidden: '#24484f',
  tileEdge: '#3d7a86',
  selected: '#f2c94c',
  heart: '#ef6a7a',
  heartEmpty: '#33474c',
  streak: '#ff9f43',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'vowel-heist.best';
