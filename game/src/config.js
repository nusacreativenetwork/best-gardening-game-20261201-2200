// Every tuning number, crop, season and colour of Season Garden in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** Logical canvas size. */
export const VIEW = { width: 1280, height: 720 };

/** Garden bed grid: 4 rows of 6 plots. */
export const BEDS = { cols: 6, rows: 4, x: 216, y: 92, plot: 128, gap: 12 };

/** Days in one season; a year is four seasons, 32 days. */
export const DAYS_PER_SEASON = 8;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7fb069', leaf: '#a7c957', sky: '#bfe3c0', bonus: ['carrot', 'strawberry'], weak: ['pumpkin'] },
  { id: 'summer', name: 'Summer', color: '#f4a259', leaf: '#e76f51', sky: '#ffe3a3', bonus: ['tomato', 'corn'], weak: ['cabbage'] },
  { id: 'autumn', name: 'Autumn', color: '#bc6c25', leaf: '#dda15e', sky: '#f2c48d', bonus: ['pumpkin', 'carrot'], weak: ['strawberry'] },
  { id: 'winter', name: 'Winter', color: '#6d9dc5', leaf: '#a8c5dd', sky: '#d7e5f0', bonus: ['cabbage'], weak: ['tomato', 'corn'] },
];

/** Growth speed multipliers by how a crop likes the current season. */
export const SEASON_RATE = { bonus: 1.6, normal: 1.0, weak: 0.55 };

/** Weather a day can have; rain waters every plot for free. */
export const WEATHER = {
  sunny: { name: 'Sunny', rain: false, icon: '☀' },
  cloudy: { name: 'Cloudy', rain: false, icon: '☁' },
  rainy: { name: 'Rainy', rain: true, icon: '☂' },
};

/**
 * The six crops. growDays is days from seed to harvest at normal speed with
 * water; seedPrice is what one seed costs, sellPrice what one harvest pays.
 * stages: the five growth stages, 0 seed .. 4 ready to harvest.
 */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', growDays: 3, seedPrice: 3, sellPrice: 8, leaf: '#4e9b47', fruit: '#e8823a', height: 34 },
  { id: 'strawberry', name: 'Strawberry', growDays: 4, seedPrice: 5, sellPrice: 12, leaf: '#3f7d3a', fruit: '#d6455b', height: 30 },
  { id: 'tomato', name: 'Tomato', growDays: 5, seedPrice: 6, sellPrice: 15, leaf: '#2f6b2a', fruit: '#e23b2e', height: 52 },
  { id: 'corn', name: 'Corn', growDays: 6, seedPrice: 7, sellPrice: 18, leaf: '#5a8f3c', fruit: '#f2c230', height: 64 },
  { id: 'pumpkin', name: 'Pumpkin', growDays: 7, seedPrice: 8, sellPrice: 22, leaf: '#3e7a33', fruit: '#ef7d1a', height: 40 },
  { id: 'cabbage', name: 'Cabbage', growDays: 5, seedPrice: 5, sellPrice: 13, leaf: '#6fae5e', fruit: '#b7d977', height: 36 },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Water a plot can hold; watering adds one unit. */
export const WATER_MAX = 2;
/** Water the can carries; refill it at the well. */
export const CAN_MAX = 12;
/** Coins and seeds the gardener starts with. */
export const START_COINS = 30;
export const START_SEEDS = { carrot: 3, strawberry: 2, tomato: 2, corn: 1, pumpkin: 1, cabbage: 2 };
/** The year's goal: earn this many coins from harvests to win. */
export const GOAL_COINS = 200;

export const PALETTE = {
  page: '#f3ead3',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3d2c1e',
  muted: '#8a7355',
  accent: '#bc6c25',
  accentSoft: '#e8b04b',
  soilDry: '#a97c50',
  soilWet: '#6f4a2f',
  soilEdge: '#7d5a38',
  bedGrass: '#8fbf6f',
  grassDark: '#6da054',
  water: '#4aa3df',
  waterDeep: '#2b7fc4',
  coin: '#f2c230',
  readyGlow: '#ffd94d',
  danger: '#c0392b',
  night: 'rgba(24, 24, 64, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest earnings are kept between visits (this browser only). */
export const BEST_KEY = 'season-garden.best-earned';
