// Mouse and keyboard input for the garden. The canvas reports clicks as
// named actions; the main loop turns them into planting, watering, buying
// and day-ending. Dragging across beds waters each bed the pointer enters.

import { BEDS, CROPS, VIEW } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_REFILL = 8;
export const ACTION_HELP = 16;

/** Geometry the renderer also uses: where each clickable zone sits. */
export function hitZones() {
  const zones = { plots: [], seeds: [], buttons: {} };
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      zones.plots.push({
        x: BEDS.x + col * (BEDS.plot + BEDS.gap),
        y: BEDS.y + row * (BEDS.plot + BEDS.gap),
        w: BEDS.plot,
        h: BEDS.plot,
      });
    }
  }
  // Seed shop rows in the left panel.
  CROPS.forEach((crop, i) => {
    zones.seeds.push({ id: crop.id, x: 12, y: 150 + i * 62, w: 188, h: 56 });
  });
  zones.buttons.endDay = { x: 1092, y: 596, w: 176, h: 46 };
  zones.buttons.well = { x: 1092, y: 300, w: 176, h: 40 };
  zones.buttons.help = { x: 1092, y: 648, w: 176, h: 34 };
  zones.buttons.restart = { x: 540, y: 470, w: 200, h: 48 };
  return zones;
}

function inside(zone, x, y) {
  return zone && x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h;
}

/** What a logical point (in the 1280x720 space) is over, if anything. */
export function pickAt(zones, x, y) {
  for (let i = 0; i < zones.plots.length; i += 1) {
    if (inside(zones.plots[i], x, y)) return { kind: 'plot', index: i };
  }
  for (const seed of zones.seeds) {
    if (inside(seed, x, y)) return { kind: 'seed', id: seed.id };
  }
  for (const [name, zone] of Object.entries(zones.buttons)) {
    if (inside(zone, x, y)) return { kind: 'button', name };
  }
  return { kind: 'none' };
}

/**
 * Wire the canvas and keys. `onPointer(x, y, dragging)` is called for every
 * press and drag step; `onClick(pick)` for a released click. Actions are
 * queued and taken with takeActions(). The pointer position is tracked in
 * logical coordinates for the watering-can cursor.
 */
export function createInput(canvas, onPointer, onClick) {
  let actions = ACTION_NONE;
  let pressing = false;
  const pointer = { x: VIEW.width / 2, y: VIEW.height / 2, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pressing = true;
    canvas.setPointerCapture(event.pointerId);
    onPointer(p.x, p.y, false);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (pressing) onPointer(p.x, p.y, true);
  });
  canvas.addEventListener('pointerup', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = false;
    pressing = false;
    onClick(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    pressing = false;
    pointer.down = false;
  });

  const KEY_ACTIONS = {
    Enter: ACTION_END_DAY,
    n: ACTION_END_DAY,
    N: ACTION_END_DAY,
    p: ACTION_PAUSE,
    P: ACTION_PAUSE,
    Escape: ACTION_PAUSE,
    r: ACTION_REFILL,
    R: ACTION_REFILL,
    h: ACTION_HELP,
    H: ACTION_HELP,
    ' ': ACTION_CONFIRM,
  };
  const seedKeys = {};
  CROPS.forEach((crop, i) => { seedKeys[String(i + 1)] = crop.id; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined) {
      actions |= action;
      event.preventDefault();
      return;
    }
    const seedId = seedKeys[event.key];
    if (seedId) window.dispatchEvent(new CustomEvent('season-garden:select-seed', { detail: seedId }));
  });

  return {
    pointer,
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
  };
}
