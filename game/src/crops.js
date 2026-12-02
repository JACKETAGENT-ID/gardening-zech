// Crop and season data for Terraced Hillside Farm.
// Every crop keeps its own schedule: days to ripen, water appetite, the
// seasons it tolerates, and what a harvest is worth. Seasons reward one
// crop each — planting the season's crop is the game's central choice.

export const SEASONS = [
  { name: 'Spring', days: 7, color: '#8fc97a', note: 'Spring rewards Terrace Rice: it ripens a day sooner.' },
  { name: 'Summer', days: 7, color: '#f2b134', note: 'Summer rewards Sun-Peppers: they grow twice as fast.' },
  { name: 'Autumn', days: 7, color: '#d97b2f', note: 'Autumn rewards Hill Beans: a double harvest.' },
  { name: 'Winter', days: 7, color: '#7fb6d9', note: 'Winter is hard: only Hill Beans keep growing.' },
];

export const CROPS = {
  rice: {
    id: 'rice',
    name: 'Terrace Rice',
    color: '#e8c832',
    sproutColor: '#7fae4e',
    seedPrice: 4,
    sellPrice: 18,
    daysToRipe: 4,
    thirst: 45, // moisture a plot must hold each day for the crop to grow
    seasons: ['Spring', 'Summer'],
    bonusSeason: 'Spring',
    blurb: '4 days · thirsty · Spring/Summer',
  },
  pepper: {
    id: 'pepper',
    name: 'Sun-Pepper',
    color: '#e2482e',
    sproutColor: '#4e9e4a',
    seedPrice: 5,
    sellPrice: 14,
    daysToRipe: 3,
    thirst: 25,
    seasons: ['Summer'],
    bonusSeason: 'Summer',
    blurb: '3 days · fast · Summer only',
  },
  bean: {
    id: 'bean',
    name: 'Hill Bean',
    color: '#7a5a2e',
    sproutColor: '#5d8a3c',
    seedPrice: 6,
    sellPrice: 22,
    daysToRipe: 5,
    thirst: 20,
    seasons: ['Autumn', 'Winter'],
    bonusSeason: 'Autumn',
    blurb: '5 days · hardy · Autumn/Winter',
  },
};

export const CROP_ORDER = ['rice', 'pepper', 'bean'];

// Growth stages, 0..4: seed, sprout, young, budding, ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Budding', 'Ripe'];

export function cropForSeason(seasonName) {
  return CROP_ORDER.map((id) => CROPS[id]).find((c) => c.bonusSeason === seasonName) ?? null;
}

export function seasonOfDay(dayNumber) {
  const index = Math.floor((dayNumber - 1) / 7) % 4;
  const dayInSeason = ((dayNumber - 1) % 7) + 1;
  return { season: SEASONS[index], seasonIndex: index, dayInSeason };
}

export function canGrowHere(crop, seasonName) {
  return crop.seasons.includes(seasonName);
}

export function growthDays(crop, seasonName) {
  let days = crop.daysToRipe;
  if (seasonName === 'Spring' && crop.id === 'rice') days -= 1;
  if (seasonName === 'Summer' && crop.id === 'pepper') days = Math.max(1, Math.ceil(days / 2));
  return days;
}

export function harvestYield(crop, seasonName) {
  return seasonName === 'Autumn' && crop.id === 'bean' ? 2 : 1;
}
