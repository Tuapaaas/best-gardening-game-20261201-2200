// Sunpatch Hollow — the season calendar. A year is four seasons of seven days
// each; every crop has one favourite season where it grows a day faster and
// sells for half as much again. The calendar strip is always on screen.

export const SEASON_LIST = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#bfe3c6', accent: '#7fb069', note: 'Lettuce & carrots thrive' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#ffe08a', accent: '#e9a319', note: 'Tomatoes & sunflowers thrive' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#f2b880', accent: '#c4622d', note: 'Pumpkins thrive' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#cfe3f2', accent: '#5b8db8', note: 'Frostberries thrive' },
];

/** Total days in a full year. */
export const DAYS_PER_YEAR = SEASON_LIST.reduce((sum, s) => sum + s.days, 0);

/** The season (and the day inside it) for an absolute day number, starting at 1. */
export function seasonForDay(day) {
  const inYear = ((day - 1) % DAYS_PER_YEAR) + 1;
  let rest = inYear;
  for (const season of SEASON_LIST) {
    if (rest <= season.days) return { season, dayInSeason: rest, year: Math.floor((day - 1) / DAYS_PER_YEAR) + 1 };
    rest -= season.days;
  }
  return { season: SEASON_LIST[0], dayInSeason: 1, year: 1 };
}

/** Look a season up by id. */
export function seasonById(id) {
  return SEASON_LIST.find((s) => s.id === id) ?? SEASON_LIST[0];
}

/** How many growth days a crop gains overnight: 1, or 2 in its favourite season. */
export function overnightGrowthFor(crop, seasonId) {
  return crop.favouriteSeason === seasonId ? 2 : 1;
}
