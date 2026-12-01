// Sunpatch Hollow — crop catalogue: every plant the garden can grow.
// Each crop has its own growth time, price, sell value, favourite season and
// a little drawing recipe (colour + fruit shape) used by the renderer.

export const CROP_LIST = [
  {
    id: 'lettuce',
    name: 'Moon Lettuce',
    days: 1,
    seedPrice: 2,
    sellPrice: 5,
    favouriteSeason: 'spring',
    leaf: '#7fb069',
    fruit: '#b7e4a8',
    fruitShape: 'leaf',
    blurb: 'Quick and leafy. Loves spring rain.',
  },
  {
    id: 'carrot',
    name: 'Ember Carrot',
    days: 2,
    seedPrice: 3,
    sellPrice: 8,
    favouriteSeason: 'spring',
    leaf: '#588157',
    fruit: '#ea580c',
    fruitShape: 'carrot',
    blurb: 'Sweet roots, ready in two days.',
  },
  {
    id: 'tomato',
    name: 'Ruby Tomato',
    days: 3,
    seedPrice: 5,
    sellPrice: 14,
    favouriteSeason: 'summer',
    leaf: '#3a7d44',
    fruit: '#d62828',
    fruitShape: 'tomato',
    blurb: 'Sun-hungry. Summer makes it sing.',
  },
  {
    id: 'sunflower',
    name: 'Golden Sunflower',
    days: 3,
    seedPrice: 5,
    sellPrice: 15,
    favouriteSeason: 'summer',
    leaf: '#4c956c',
    fruit: '#f9c74f',
    fruitShape: 'sunflower',
    blurb: 'Tall, bright, and always facing the sun.',
  },
  {
    id: 'pumpkin',
    name: 'Harvest Pumpkin',
    days: 4,
    seedPrice: 7,
    sellPrice: 22,
    favouriteSeason: 'autumn',
    leaf: '#2d6a4f',
    fruit: '#e07a2f',
    fruitShape: 'pumpkin',
    blurb: 'Slow and heavy. Autumn is its season.',
  },
  {
    id: 'frostberry',
    name: 'Frostberry',
    days: 5,
    seedPrice: 9,
    sellPrice: 30,
    favouriteSeason: 'winter',
    leaf: '#52796f',
    fruit: '#7b2fbe',
    fruitShape: 'berry',
    blurb: 'A patient berry that ripens in the cold.',
  },
];

/** Look a crop up by id; returns undefined for an unknown id. */
export function cropById(id) {
  return CROP_LIST.find((crop) => crop.id === id);
}

/** Growth stages a crop passes through, in order. */
export const GROWTH_STAGES = ['seed', 'sprout', 'growing', 'mature'];

/** The stage name for a plot that has grown `grown` days out of `days` total. */
export function growthStageFor(crop, grown) {
  if (grown <= 0) return 'seed';
  if (grown >= crop.days) return 'mature';
  if (grown >= Math.ceil(crop.days * 0.66)) return 'growing';
  return 'sprout';
}

/** Coins one harvested crop sells for this season (season bonus: +50%). */
export function sellValueFor(crop, seasonId) {
  const bonus = crop.favouriteSeason === seasonId ? 1.5 : 1;
  return Math.round(crop.sellPrice * bonus);
}
