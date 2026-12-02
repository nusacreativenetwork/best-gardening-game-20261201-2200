// The garden's state and every rule that changes it: planting, watering,
// harvesting, buying seeds, and the overnight step that grows the crops,
// dries the soil and rolls the weather forward. Water and soil carry between
// days, so what you water today still matters tomorrow.

import {
  BEDS, CAN_MAX, CROP_BY_ID, CROPS, DAYS_PER_SEASON, GOAL_COINS, SEASONS,
  START_COINS, START_SEEDS, WATER_MAX,
} from './config.js';
import { seasonOf, seasonRate, weatherFor } from './seasons.js';

export const EVENT_NONE = 0;
export const EVENT_YEAR_OVER = 1;

/** A fresh garden: empty beds, starter seeds and coins, day 1 of spring. */
export function createGarden(rng) {
  const plots = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) {
    plots.push({ crop: null, progress: 0, water: 0, dryDays: 0, wilted: false });
  }
  const garden = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    canWater: CAN_MAX,
    selectedSeed: 'carrot',
    weather: weatherFor(1, rng),
    yearOver: false,
    won: false,
    log: ['Welcome! Plant a seed, water it, harvest when it glows.'],
  };
  return garden;
}

/** Growth stage 0..4 of a plot from its progress (1.0 = ready). */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.progress >= 1) return 4;
  return Math.min(3, Math.floor(plot.progress * 4));
}

/** A plot is ready to pick. */
export function plotReady(plot) {
  return plot.crop !== null && plot.progress >= 1;
}

/** Plant the selected seed in an empty plot. Returns a message or null. */
export function plantSeed(garden, index) {
  const plot = garden.plots[index];
  if (!plot || plot.crop) return null;
  const id = garden.selectedSeed;
  if (garden.seeds[id] <= 0) return `No ${CROP_BY_ID[id].name} seeds left — buy more below.`;
  garden.seeds[id] -= 1;
  plot.crop = id;
  plot.progress = 0;
  plot.water = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  return `Planted ${CROP_BY_ID[id].name}. Water it!`;
}

/** Water one plot from the can. Returns a message or null. */
export function waterPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.crop) return null;
  if (garden.canWater <= 0) return 'The can is empty — refill at the well (R).';
  if (plot.water >= WATER_MAX) return null;
  garden.canWater -= 1;
  plot.water += 1;
  plot.wilted = false;
  plot.dryDays = 0;
  return null;
}

/** Harvest a ready plot: the crop goes to the basket and pays coins. */
export function harvestPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plotReady(plot)) return null;
  const crop = CROP_BY_ID[plot.crop];
  garden.basket[plot.crop] += 1;
  garden.harvested += 1;
  garden.coins += crop.sellPrice;
  garden.earned += crop.sellPrice;
  plot.crop = null;
  plot.progress = 0;
  plot.water = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  return `Harvested ${crop.name} +${crop.sellPrice} coins!`;
}

/** Buy one seed of a crop when the coins cover it. */
export function buySeed(garden, id) {
  const crop = CROP_BY_ID[id];
  if (garden.coins < crop.seedPrice) return `Need ${crop.seedPrice} coins for ${crop.name} seeds.`;
  garden.coins -= crop.seedPrice;
  garden.seeds[id] += 1;
  return `Bought 1 ${crop.name} seed.`;
}

/** Refill the watering can at the well. */
export function refillCan(garden) {
  if (garden.canWater >= CAN_MAX) return null;
  garden.canWater = CAN_MAX;
  return 'Can refilled at the well.';
}

/** Push a short line into the garden's message log (newest last, kept short). */
export function say(garden, message) {
  garden.log.push(message);
  if (garden.log.length > 3) garden.log.shift();
}

/**
 * End the day: rain waters the beds, each crop grows by its season rate
 * (faster when the soil is wet, slower when dry), dry soil wilts crops left
 * thirsty two days running, and the calendar rolls to the next day.
 * Returns EVENT_YEAR_OVER on the last day of winter.
 */
export function endDay(garden, rng) {
  const { season } = seasonOf(garden.day);
  const grew = [];
  const ready = [];
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    if (garden.weather.rain) plot.water = Math.min(WATER_MAX, plot.water + 1);
    const crop = CROP_BY_ID[plot.crop];
    if (plot.water > 0) {
      const before = plotStage(plot);
      plot.progress = Math.min(1, plot.progress + seasonRate(plot.crop, season) / crop.growDays);
      plot.water -= 1;
      plot.dryDays = 0;
      const after = plotStage(plot);
      if (after > before) grew.push(crop.name);
      if (plot.progress >= 1 && before < 4) ready.push(crop.name);
    } else {
      plot.dryDays += 1;
      const before = plotStage(plot);
      plot.progress = Math.min(1, plot.progress + (seasonRate(plot.crop, season) / crop.growDays) * 0.35);
      if (plotStage(plot) > before) grew.push(crop.name);
      if (plot.dryDays >= 2) plot.wilted = true;
    }
  }
  garden.day += 1;
  if (garden.day > DAYS_PER_SEASON * SEASONS.length) {
    garden.yearOver = true;
    garden.won = garden.earned >= GOAL_COINS;
    say(garden, garden.won
      ? `Year over! You earned ${garden.earned} coins — goal met!`
      : `Year over! You earned ${garden.earned} of ${GOAL_COINS} coins.`);
    return EVENT_YEAR_OVER;
  }
  garden.weather = weatherFor(garden.day, rng);
  const { season: nextSeason } = seasonOf(garden.day);
  const bits = [];
  if (garden.weather.rain) bits.push('Rain watered the beds');
  if (ready.length > 0) bits.push(`${ready.length} crop${ready.length > 1 ? 's' : ''} ready: ${[...new Set(ready)].join(', ')}`);
  else if (grew.length > 0) bits.push(`${[...new Set(grew)].join(', ')} grew`);
  if (seasonOf(garden.day - 1).season.id !== nextSeason.id) bits.push(`A new season: ${nextSeason.name}!`);
  say(garden, bits.length > 0 ? `Day ${garden.day} — ${bits.join('. ')}.` : `Day ${garden.day} — quiet night in the garden.`);
  return EVENT_NONE;
}

/** How many plots are planted, ready, or wilted — for the HUD counts. */
export function gardenCounts(garden) {
  let planted = 0;
  let ready = 0;
  let wilted = 0;
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    planted += 1;
    if (plotReady(plot)) ready += 1;
    if (plot.wilted) wilted += 1;
  }
  return { planted, ready, wilted };
}
