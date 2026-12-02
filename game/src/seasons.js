// The season calendar: which season a day belongs to, where the day sits in
// it, how fast a crop grows in it, and what weather the day brings.

import { CROPS, CROP_BY_ID, DAYS_PER_SEASON, SEASONS, SEASON_RATE, WEATHER } from './config.js';

/** Season (0..3) and day-in-season (1..8) for an absolute day (1..32). */
export function seasonOf(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return { index, season: SEASONS[index], dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

/** Growth multiplier for a crop in a season: bonus, normal or weak. */
export function seasonRate(cropId, season) {
  if (season.bonus.includes(cropId)) return SEASON_RATE.bonus;
  if (season.weak.includes(cropId)) return SEASON_RATE.weak;
  return SEASON_RATE.normal;
}

/** Short label for a crop's season feeling, used in the seed shop. */
export function seasonNote(cropId, season) {
  if (season.bonus.includes(cropId)) return '★ loves it';
  if (season.weak.includes(cropId)) return '✕ slow now';
  return '· grows fine';
}

/** Weather for a day, drawn from the seeded generator. Winter rains less, spring more. */
export function weatherFor(day, rng) {
  const { season } = seasonOf(day);
  const roll = rng.next();
  if (season.id === 'spring') return roll < 0.35 ? WEATHER.rainy : roll < 0.6 ? WEATHER.cloudy : WEATHER.sunny;
  if (season.id === 'winter') return roll < 0.12 ? WEATHER.rainy : roll < 0.55 ? WEATHER.cloudy : WEATHER.sunny;
  return roll < 0.22 ? WEATHER.rainy : roll < 0.5 ? WEATHER.cloudy : WEATHER.sunny;
}

/** The season-bonus line shown beside the calendar: which crops thrive now. */
export function bonusLine(season) {
  const names = season.bonus.map((id) => CROP_BY_ID[id].name);
  return `${season.name} favours ${names.join(' & ')}`;
}

/** Every crop with its season note, for the shop tooltip row. */
export function cropSeasonNotes(season) {
  return CROPS.map((crop) => ({ id: crop.id, note: seasonNote(crop.id, season) }));
}
