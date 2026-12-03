// Keyboard and pointer input. Held keys steer the selected tile; one-shot presses
// (start, pause, a vowel, a hint) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice. Pointer clicks
// are reported as positions and hit-tested by the caller, because only the renderer
// knows where the tiles and buttons sit.
import { VOWELS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HINT = new Set(['KeyH']);
const VOWEL_KEYS = new Set(VOWELS.map((vowel) => `Key${vowel}`));

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let vowels = [];
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (VOWEL_KEYS.has(event.code)) {
      if (!event.repeat) vowels.push(event.code.slice(3));
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Vowel keys pressed since the last call, in order. */
    takeVowels() {
      const taken = vowels;
      vowels = [];
      return taken;
    },
    /** Pointer clicks since the last call, in CSS pixels relative to the canvas. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
