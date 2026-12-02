// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward from a fresh garden for a fixed number of days —
// planting, watering, harvesting and replanting through the seasons — so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The watering can is left hovering over a bed, mid-pour.

import { CROPS } from './config.js';
import { createRandom } from './random.js';
import { seasonOf } from './seasons.js';
import {
  buySeed, createGarden, endDay, harvestPlot, plantSeed, plotReady,
  refillCan, say, waterPlot,
} from './state.js';
import { SCREEN_PLAY } from './render.js';

/** Water every planted plot until its soil is full, refilling the can. */
function waterAll(garden) {
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    while (plot.water < 2) {
      if (garden.canWater <= 0) refillCan(garden);
      waterPlot(garden, garden.plots.indexOf(plot));
    }
  }
}

/** Harvest every ready plot. */
function harvestAll(garden) {
  garden.plots.forEach((plot, i) => {
    if (plotReady(plot)) harvestPlot(garden, i);
  });
}

/**
 * One day of real play: harvest what is ready, plant the season's favoured
 * crops in the empty beds, water everything, then end the day.
 */
function playDay(garden, rng) {
  harvestAll(garden);
  const { season } = seasonOf(garden.day);
  const favourites = [...season.bonus, ...CROPS.map((c) => c.id)];
  let pick = 0;
  garden.plots.forEach((plot, i) => {
    if (plot.crop) return;
    const id = favourites[pick % favourites.length];
    pick += 1;
    garden.selectedSeed = id;
    if (garden.seeds[id] <= 0) buySeed(garden, id);
    plantSeed(garden, i);
  });
  waterAll(garden);
  refillCan(garden);
  endDay(garden, rng);
}

/** Plant a crop in a list of plot indices, buying seeds while coins allow. */
function plantRow(garden, id, indices) {
  garden.selectedSeed = id;
  for (const i of indices) {
    if (garden.seeds[id] <= 0) {
      const bought = buySeed(garden, id);
      if (!bought) break;
    }
    plantSeed(garden, i);
  }
  waterAll(garden);
}

/** Stock the seed shop for the shot: buy two of each crop while the coins
 * allow, and grant the rest as staged stock so no row shows empty. */
function topUpSeeds(garden) {
  for (const crop of CROPS) {
    while (garden.seeds[crop.id] < 2) {
      const coinsBefore = garden.coins;
      buySeed(garden, crop.id);
      if (garden.coins === coinsBefore) garden.seeds[crop.id] += 1;
    }
  }
  if (garden.coins < 25) garden.coins = 25;
}

/** A fresh garden played forward to a chosen day, with a staged pointer. */
function stageGarden(targetDay, pointer) {
  const rng = createRandom(1);
  const garden = createGarden(rng);
  // Day 1: a first planting across the beds, so stages spread out.
  plantRow(garden, 'carrot', [0, 1, 2, 3, 4, 5]);
  plantRow(garden, 'strawberry', [6, 7, 8]);
  plantRow(garden, 'tomato', [9, 10, 11]);
  plantRow(garden, 'corn', [12, 13]);
  plantRow(garden, 'pumpkin', [18, 19]);
  plantRow(garden, 'cabbage', [20, 21]);
  waterAll(garden);
  refillCan(garden);
  endDay(garden, rng);
  // Day 2: younger sprouts in the remaining beds.
  plantRow(garden, 'strawberry', [14, 15]);
  plantRow(garden, 'corn', [16, 17]);
  plantRow(garden, 'tomato', [22, 23]);
  waterAll(garden);
  refillCan(garden);
  endDay(garden, rng);
  // Keep playing real days until the target day.
  while (garden.day < targetDay && !garden.yearOver) playDay(garden, rng);
  topUpSeeds(garden);
  refillCan(garden);
  if (targetDay >= 30) {
    // The late garden shows off: top the can up and leave it mid-pour.
    say(garden, 'A rich winter garden — the baskets are full!');
  }
  garden.selectedSeed = targetDay < 9 ? 'carrot' : targetDay < 16 ? 'tomato' : 'cabbage';
  return {
    garden,
    screen: SCREEN_PLAY,
    best: Math.max(0, garden.earned - 12),
    pointer: pointer ?? { x: 620, y: 300, down: true },
    showHelp: false,
  };
}

/**
 * Set the world to the named scene (start, play, harvest or end; any other
 * name is start) and return what the renderer needs to paint it.
 */
export function stageShot(name) {
  if (name === 'play') return stageGarden(9, { x: 700, y: 300, down: true });
  if (name === 'harvest') return stageGarden(16, { x: 560, y: 428, down: true });
  if (name === 'end') return stageGarden(30, { x: 620, y: 300, down: true });
  return stageGarden(3, { x: 480, y: 300, down: true });
}
