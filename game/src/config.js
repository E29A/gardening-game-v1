// Lumina Greenhouse — configuration.
// One place for every number the game tunes by: the canvas size, the three
// crops and what makes each one different, the four seasons and which crop
// each one favours, and the day length and the coin goal that ends the run.
export const CONFIG = {
  WIDTH: 1280,
  HEIGHT: 720,

  // The top bar (calendar) and the left panel (inventory) are fixed chrome;
  // the garden fills the rest of the canvas.
  TOP_BAR_H: 64,
  PANEL_W: 232,

  // A day is 24 seconds of real time; N or the Next Day button ends it early.
  DAY_SECONDS: 24,
  DAYS_PER_SEASON: 5,
  TOTAL_DAYS: 20,
  COIN_GOAL: 100,

  // Each morning the greenhouse delivers two fresh seed packets.
  SEEDS_PER_DAY: 2,

  // Water drains from a full pod in about this many seconds while it grows.
  WATER_DRAIN_SECONDS: 14,

  // A pod is 4 columns by 2 rows. Pods are laid out from these numbers.
  POD_COLS: 4,
  POD_ROWS: 2,
  POD_W: 236,
  POD_H: 262,

  // Crops: id, display name, colour family, growth stages, seconds of watered
  // growth per stage, coins on harvest, and the season that doubles its speed.
  CROPS: [
    {
      id: 'fern',
      name: 'Glow-Fern',
      short: 'FERN',
      color: 0x2ee6ff,
      dark: 0x0e7d99,
      glow: '#2ee6ff',
      stages: 3,
      secondsPerStage: 6,
      coins: 5,
      favouredSeason: 'spring',
      blurb: 'Fast and bright.',
    },
    {
      id: 'bulb',
      name: 'Sun-Bulb',
      short: 'BULB',
      color: 0xffb020,
      dark: 0x9a6200,
      glow: '#ffb020',
      stages: 4,
      secondsPerStage: 8,
      coins: 12,
      favouredSeason: 'summer',
      blurb: 'Steady and warm.',
    },
    {
      id: 'orchid',
      name: 'Void-Orchid',
      short: 'ORCHID',
      color: 0xff3df0,
      dark: 0x8f1d8c,
      glow: '#ff3df0',
      stages: 5,
      secondsPerStage: 10,
      coins: 25,
      favouredSeason: 'autumn',
      blurb: 'Slow and rare.',
    },
  ],

  // Seasons in order. Each one lasts DAYS_PER_SEASON days; the last day of
  // the fourth season ends the run. Winter favours nothing and halves speed.
  SEASONS: [
    { id: 'spring', name: 'Spring', icon: 'sprout', color: 0x7dff9a, glow: '#7dff9a' },
    { id: 'summer', name: 'Summer', icon: 'sun', color: 0xffd23d, glow: '#ffd23d' },
    { id: 'autumn', name: 'Autumn', icon: 'leaf', color: 0xff8a3d, glow: '#ff8a3d' },
    { id: 'winter', name: 'Winter', icon: 'snow', color: 0x9fd8ff, glow: '#9fd8ff' },
  ],
};

// Look a crop up by id; the game never indexes CROPS by position.
export function cropById(id) {
  return CONFIG.CROPS.find((c) => c.id === id) ?? null;
}

// Which season a day number falls in (day 1 is the first day of Spring).
export function seasonForDay(day) {
  const index = Math.min(
    CONFIG.SEASONS.length - 1,
    Math.floor((day - 1) / CONFIG.DAYS_PER_SEASON),
  );
  return CONFIG.SEASONS[index];
}

// How fast a crop grows in a season: doubled in its favoured season, halved
// in Winter, normal otherwise. This is the choice the calendar asks for.
export function growthRate(crop, season) {
  if (crop.favouredSeason === season.id) return 2;
  if (season.id === 'winter') return 0.5;
  return 1;
}
