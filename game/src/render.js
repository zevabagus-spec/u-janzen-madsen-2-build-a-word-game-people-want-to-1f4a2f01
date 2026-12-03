// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the tiles and the panels — nothing
// here knows the rules, and nothing here loads a file. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import {
  FIELD,
  FONT,
  HEARTS,
  HINT_COST,
  PALETTE,
  ROUNDS,
  ROUND_SECONDS,
  START_COINS,
  TILE,
  VOWELS,
  VOWEL_BUTTON,
} from './config.js';
import { VOWEL_SET } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 760, top: 118, line: 30, bottom: 56 };
const MESSAGE_FADE_SECONDS = 3;
const HINT_BUTTON = { width: 300, height: 46, y: 596 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function tileRowX(wordLength) {
  return (FIELD.width - (wordLength * TILE.size + (wordLength - 1) * TILE.gap)) / 2;
}

function vowelRowX() {
  return (FIELD.width - (VOWELS.length * VOWEL_BUTTON.width + (VOWELS.length - 1) * VOWEL_BUTTON.gap)) / 2;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const scoreLabel = cachedLabel('Score ');
  const roundLabel = cachedLabel('Round ');
  const coinsLabel = cachedLabel('Coins ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const solvedLabel = cachedLabel('Words cracked ');
  const streakLabel = cachedLabel('Best streak x');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    view.ratio = ratio;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  /** Bold text centred vertically on (x, y): the baseline is the middle, so a label
   * sits in the middle of its tile or button instead of hanging below it. */
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(value, x, y);
  }

  function plainText(value, x, y, size, color, align) {
    if (!fonts.has(-size)) fonts.set(-size, `${size}px ${FONT}`);
    context.font = fonts.get(-size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.beginPath();
    context.moveTo(x, y + size * 0.32);
    context.bezierCurveTo(x, y, x - size * 0.55, y - size * 0.05, x - size * 0.5, y + size * 0.28);
    context.bezierCurveTo(x - size * 0.5, y + size * 0.6, x, y + size * 0.9, x, y + size);
    context.bezierCurveTo(x, y + size * 0.9, x + size * 0.5, y + size * 0.6, x + size * 0.5, y + size * 0.28);
    context.bezierCurveTo(x + size * 0.55, y - size * 0.05, x, y, x, y + size * 0.32);
    context.fill();
  }

  function drawCoin(x, y, radius, spent) {
    context.fillStyle = spent ? PALETTE.heartEmpty : PALETTE.gold;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = spent ? PALETTE.muted : PALETTE.goldDim;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, radius - 3, 0, Math.PI * 2);
    context.stroke();
    if (!spent) text('V', x, y, Math.round(radius), '#5c4a12', 'center');
  }

  function drawTile(letter, revealed, isVowel, selected, x, y) {
    const shake = 0;
    context.fillStyle = revealed && isVowel ? PALETTE.correct : PALETTE.tile;
    roundRect(x + shake, y, TILE.size, TILE.size, 12);
    context.fill();
    context.strokeStyle = selected ? PALETTE.selected : PALETTE.tileEdge;
    context.lineWidth = selected ? 4 : 2;
    roundRect(x + shake, y, TILE.size, TILE.size, 12);
    context.stroke();
    if (revealed) text(letter, x + TILE.size / 2, y + TILE.size / 2, 44, PALETTE.text, 'center');
    else plainText('?', x + TILE.size / 2, y + TILE.size / 2 + 14, 36, PALETTE.muted, 'center');
  }

  /** The word tiles, at their usual row unless the caller places them elsewhere. */
  function drawWord(state, y = TILE.y) {
    const startX = tileRowX(state.word.length);
    for (let index = 0; index < state.word.length; index += 1) {
      const letter = state.word[index];
      drawTile(letter, state.revealed[index], VOWEL_SET.has(letter), state.selected === index && state.roundState === 'playing', startX + index * (TILE.size + TILE.gap), y);
    }
  }

  /** The five vowel buttons, at their usual row unless the caller places them elsewhere. */
  function drawVowelButtons(state, y = VOWEL_BUTTON.y) {
    const startX = vowelRowX();
    for (let index = 0; index < VOWELS.length; index += 1) {
      const vowel = VOWELS[index];
      const x = startX + index * (VOWEL_BUTTON.width + VOWEL_BUTTON.gap);
      const correct = state.correctGuesses.includes(vowel);
      const wrong = state.wrongGuesses.includes(vowel);
      context.fillStyle = correct ? PALETTE.correct : wrong ? '#3a2222' : PALETTE.panel;
      roundRect(x, y, VOWEL_BUTTON.width, VOWEL_BUTTON.height, 14);
      context.fill();
      context.strokeStyle = correct ? PALETTE.correct : wrong ? PALETTE.wrong : PALETTE.panelEdge;
      context.lineWidth = 2;
      roundRect(x, y, VOWEL_BUTTON.width, VOWEL_BUTTON.height, 14);
      context.stroke();
      text(vowel, x + VOWEL_BUTTON.width / 2, y + VOWEL_BUTTON.height / 2, 48, wrong ? PALETTE.wrong : PALETTE.text, 'center');
      if (wrong) {
        context.strokeStyle = PALETTE.wrong;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(x + 18, y + VOWEL_BUTTON.height / 2);
        context.lineTo(x + VOWEL_BUTTON.width - 18, y + VOWEL_BUTTON.height / 2);
        context.stroke();
      }
      if (correct) plainText('fits', x + VOWEL_BUTTON.width / 2, y + VOWEL_BUTTON.height - 12, 15, '#d8f5e3', 'center');
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 28, 36, 30, PALETTE.text, 'left');
    text(`${roundLabel(state.round)} of ${ROUNDS}`, FIELD.width / 2, 36, 30, PALETTE.text, 'center');
    for (let heart = 0; heart < HEARTS; heart += 1) {
      drawHeart(FIELD.width - 36 - heart * 34, 22, 22, heart < state.hearts);
    }
    // The clock: a thin bar under the HUD, gold while there is time, red when it runs low.
    const barWidth = FIELD.width - 56;
    const fraction = Math.max(0, state.timer / ROUND_SECONDS);
    context.fillStyle = PALETTE.panel;
    context.fillRect(28, 64, barWidth, 8);
    context.fillStyle = fraction > 0.25 ? PALETTE.gold : PALETTE.wrong;
    context.fillRect(28, 64, barWidth * fraction, 8);
    plainText(`${Math.ceil(state.timer)}s`, FIELD.width - 28, 78, 18, PALETTE.muted, 'right');
  }

  function drawCoins(state) {
    const y = TILE.y + TILE.size + 34;
    plainText(coinsLabel(state.coins), 28, y - 8, 22, PALETTE.text, 'left');
    const startX = 150;
    for (let coin = 0; coin < START_COINS; coin += 1) {
      drawCoin(startX + coin * 34, y + 4, 11, coin >= state.coins);
    }
    if (state.streak >= 2) {
      text(`Streak x${Math.min(state.streak, 5)}`, FIELD.width - 28, y - 8, 26, PALETTE.streak, 'right');
    }
  }

  function drawHintButton(state) {
    const x = (FIELD.width - HINT_BUTTON.width) / 2;
    const y = HINT_BUTTON.y;
    const affordable = state.coins > HINT_COST && state.roundState === 'playing';
    context.fillStyle = affordable ? PALETTE.panel : '#15262b';
    roundRect(x, y, HINT_BUTTON.width, HINT_BUTTON.height, 10);
    context.fill();
    context.strokeStyle = affordable ? PALETTE.panelEdge : PALETTE.heartEmpty;
    context.lineWidth = 2;
    roundRect(x, y, HINT_BUTTON.width, HINT_BUTTON.height, 10);
    context.stroke();
    plainText(`H — Buy a tip: reveal a vowel (${HINT_COST} coins)`, FIELD.width / 2, y + 29, 20, affordable ? PALETTE.text : PALETTE.muted, 'center');
  }

  function drawMessage(state) {
    if (state.messageAge > MESSAGE_FADE_SECONDS || state.message === '') return;
    const alpha = state.messageAge > MESSAGE_FADE_SECONDS - 0.8 ? (MESSAGE_FADE_SECONDS - state.messageAge) / 0.8 : 1;
    context.globalAlpha = Math.max(0, Math.min(1, alpha));
    const color = state.messageKind === 'correct' ? PALETTE.correct : state.messageKind === 'wrong' ? PALETTE.wrong : PALETTE.muted;
    plainText(state.message, FIELD.width / 2, 668, 22, color, 'center');
    context.globalAlpha = 1;
  }

  /** A centred panel; `y` places it explicitly, otherwise it is centred vertically. */
  function drawPanel(title, lines, prompt, y = null) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    if (y === null) y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, PANEL.width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 70, 50, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, lines[index].startsWith('—') ? PALETTE.gold : PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 24, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'The vowels were stolen. Steal them back.',
    'Consonants are shown — vowels are hidden.',
    'Press A E I O U (or click a vowel) to place it.',
    'A vowel that fits flips every matching slot and pays.',
    'A wrong vowel costs one coin. Broke means the round is lost.',
    'H buys a tip for 3 coins. 5 rounds, 3 hearts, 60 seconds each.',
    '— Controls: ← → pick a tile · A E I O U place · H tip · P pause —',
  ];

  /** Paint one frame: the board, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // The vault wall and floor behind everything.
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, FIELD.height - 56, FIELD.width, 56);

    if (screen === SCREEN_TITLE) {
      // The cover: a demo board on top — a word mid-heist with its vowels still
      // hidden — and the rules panel beneath it, so one glance shows the game.
      if (best > 0) plainText(bestLabel(best), FIELD.width / 2, 34, 22, PALETTE.muted, 'center');
      drawWord(state, 62);
      drawVowelButtons(state, 176);
      drawPanel('VOWEL HEIST', TITLE_LINES, 'Press Space or click to start', 302);
      return;
    }
    drawHud(state);
    plainText(`CATEGORY: ${state.category}`, FIELD.width / 2, 116, 24, PALETTE.gold, 'center');
    plainText('The vowels were stolen — steal them back.', FIELD.width / 2, 148, 19, PALETTE.muted, 'center');
    drawWord(state);
    drawCoins(state);
    drawVowelButtons(state);
    drawHintButton(state);
    drawMessage(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The vault will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      // Dim the board behind the panel so the result, not the leftover tiles, is
      // what the eye reads first.
      context.globalAlpha = 0.55;
      context.fillStyle = PALETTE.backdrop;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.globalAlpha = 1;
      const won = state.gameOver === 'won';
      const overLines = [
        won ? 'Every word cracked. The vault is yours.' : 'The vault keeps its vowels this time.',
        '',
        finalLabel(state.score),
        solvedLabel(state.roundsSolved) + ` of ${ROUNDS}`,
        streakLabel(state.bestStreak),
        best > 0 ? bestLabel(best) : '',
      ];
      drawPanel(won ? 'HEIST COMPLETE!' : 'CAUGHT!', overLines, 'Press Space or click to play again');
    }
  }

  /** Convert a click in CSS pixels (relative to the canvas) to logical playfield pixels. */
  function toLogical(cssX, cssY) {
    const deviceX = cssX * view.ratio;
    const deviceY = cssY * view.ratio;
    return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
  }

  /** Which word tile a click lands on, or -1. */
  function tileAt(cssX, cssY, wordLength) {
    const point = toLogical(cssX, cssY);
    if (point.y < TILE.y || point.y > TILE.y + TILE.size) return -1;
    const startX = tileRowX(wordLength);
    const index = Math.floor((point.x - startX) / (TILE.size + TILE.gap));
    if (index < 0 || index >= wordLength) return -1;
    const within = point.x - startX - index * (TILE.size + TILE.gap);
    return within <= TILE.size ? index : -1;
  }

  /** Which vowel button a click lands on, or ''. */
  function vowelAt(cssX, cssY) {
    const point = toLogical(cssX, cssY);
    if (point.y < VOWEL_BUTTON.y || point.y > VOWEL_BUTTON.y + VOWEL_BUTTON.height) return '';
    const startX = vowelRowX();
    const index = Math.floor((point.x - startX) / (VOWEL_BUTTON.width + VOWEL_BUTTON.gap));
    if (index < 0 || index >= VOWELS.length) return '';
    const within = point.x - startX - index * (VOWEL_BUTTON.width + VOWEL_BUTTON.gap);
    return within <= VOWEL_BUTTON.width ? VOWELS[index] : '';
  }

  /** Whether a click lands on the hint button. */
  function hintAt(cssX, cssY) {
    const point = toLogical(cssX, cssY);
    const x = (FIELD.width - HINT_BUTTON.width) / 2;
    return point.x >= x && point.x <= x + HINT_BUTTON.width && point.y >= HINT_BUTTON.y && point.y <= HINT_BUTTON.y + HINT_BUTTON.height;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, tileAt, vowelAt, hintAt };
}
