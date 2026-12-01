// Sunpatch Hollow — garden state: the beds, the plots, the inventories, the
// coins and the day. Every rule of the game lives here: planting, watering,
// overnight growth, harvesting, buying seeds and selling the harvest.

import { cropById, growthStageFor, sellValueFor } from './crops.js';
import { overnightGrowthFor, seasonForDay } from './seasons.js';

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;
export const STARTING_COINS = 24;

/** One empty plot of soil. */
export function emptyPlot() {
  return { cropId: null, grown: 0, moisture: 0, justPlanted: false, justWatered: false };
}

/** A fresh garden: four beds of six empty plots. */
export function freshBeds() {
  return Array.from({ length: BED_COUNT }, () =>
    Array.from({ length: PLOTS_PER_BED }, () => emptyPlot()),
  );
}

/** A fresh game state for a normal (non-screenshot) play session. */
export function freshGameState() {
  return {
    day: 1,
    coins: STARTING_COINS,
    earnedTotal: 0,
    seeds: { lettuce: 3, carrot: 2, tomato: 1, sunflower: 1, pumpkin: 0, frostberry: 0 },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0, frostberry: 0 },
    beds: freshBeds(),
    selectedTool: 'can',
    selectedSeed: 'tomato',
    message: 'Welcome to Sunpatch Hollow! Pick a seed, plant it, water it, harvest it.',
    lastEvent: '',
    daysPlayed: 0,
    harvestsTotal: 0,
  };
}

/** The plot object at bed/plot, or null when the coordinates are outside the beds. */
export function plotAt(state, bed, plot) {
  if (bed < 0 || bed >= state.beds.length) return null;
  if (plot < 0 || plot >= state.beds[bed].length) return null;
  return state.beds[bed][plot];
}

/** Plant the selected seed in a plot. Returns a short message for the player. */
export function plantSeedInPlot(state, bed, plot) {
  const target = plotAt(state, bed, plot);
  if (!target) return 'That is not a plot.';
  if (target.cropId) return 'Something already grows here.';
  const crop = cropById(state.selectedSeed);
  if (!crop) return 'Pick a seed first.';
  if ((state.seeds[crop.id] ?? 0) <= 0) return `No ${crop.name} seeds left — buy more in the seed shop.`;
  state.seeds[crop.id] -= 1;
  target.cropId = crop.id;
  target.grown = 0;
  target.moisture = 0;
  target.justPlanted = true;
  state.lastEvent = 'plant';
  state.message = `Planted ${crop.name}. Water it so it can grow overnight!`;
  return state.message;
}

/** Water a plot: soil stays damp for two days and the crop can grow overnight. */
export function waterPlot(state, bed, plot) {
  const target = plotAt(state, bed, plot);
  if (!target) return 'That is not a plot.';
  if (!target.cropId) {
    target.moisture = 2;
    state.lastEvent = 'water';
    state.message = 'Watered bare soil — it will stay damp for planting.';
    return state.message;
  }
  target.moisture = 2;
  target.justWatered = true;
  state.lastEvent = 'water';
  const crop = cropById(target.cropId);
  state.message = `Watered the ${crop.name}. It will grow when the day ends.`;
  return state.message;
}

/** Pick a ripe crop. Returns a short message for the player. */
export function harvestPlot(state, bed, plot) {
  const target = plotAt(state, bed, plot);
  if (!target) return 'That is not a plot.';
  if (!target.cropId) return 'Nothing grows here yet.';
  const crop = cropById(target.cropId);
  if (growthStageFor(crop, target.grown) !== 'mature') {
    return `${crop.name} is not ripe yet — give it another day or two.`;
  }
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
  state.harvestsTotal += 1;
  target.cropId = null;
  target.grown = 0;
  target.moisture = Math.max(0, target.moisture - 1);
  state.lastEvent = 'harvest';
  state.message = `Harvested a ${crop.name}! Sell it from the harvest basket.`;
  return state.message;
}

/** Clear a plot back to bare soil (shovel). */
export function clearPlot(state, bed, plot) {
  const target = plotAt(state, bed, plot);
  if (!target) return 'That is not a plot.';
  if (!target.cropId) return 'This plot is already bare.';
  const crop = cropById(target.cropId);
  target.cropId = null;
  target.grown = 0;
  state.lastEvent = 'clear';
  state.message = `Cleared the ${crop.name} sprout. The soil is ready again.`;
  return state.message;
}

/** Buy one seed of a crop with coins. Returns a short message for the player. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 'Unknown seed.';
  if (state.coins < crop.seedPrice) return `Not enough coins for ${crop.name} seeds (${crop.seedPrice} coins).`;
  state.coins -= crop.seedPrice;
  state.seeds[crop.id] = (state.seeds[crop.id] ?? 0) + 1;
  state.lastEvent = 'buy';
  state.message = `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`;
  return state.message;
}

/** Sell everything in the harvest basket. Returns the coins earned. */
export function sellAllHarvest(state) {
  const { season } = seasonForDay(state.day);
  let earned = 0;
  let count = 0;
  for (const cropId of Object.keys(state.harvest)) {
    const n = state.harvest[cropId] ?? 0;
    if (n <= 0) continue;
    const crop = cropById(cropId);
    earned += n * sellValueFor(crop, season.id);
    count += n;
    state.harvest[cropId] = 0;
  }
  if (count === 0) {
    state.message = 'The harvest basket is empty — grow something first!';
    return 0;
  }
  state.coins += earned;
  state.earnedTotal += earned;
  state.lastEvent = 'sell';
  state.message = `Sold ${count} harvest${count > 1 ? 's' : ''} for ${earned} coins!`;
  return earned;
}

/** End the day: watered crops grow, moisture dries a little, the season may turn. */
export function endDay(state) {
  const { season } = seasonForDay(state.day);
  let grownCount = 0;
  let thirstyCount = 0;
  for (const bed of state.beds) {
    for (const plot of bed) {
      plot.justPlanted = false;
      plot.justWatered = false;
      if (!plot.cropId) {
        plot.moisture = Math.max(0, plot.moisture - 1);
        continue;
      }
      const crop = cropById(plot.cropId);
      if (plot.moisture > 0) {
        plot.grown = Math.min(crop.days, plot.grown + overnightGrowthFor(crop, season.id));
        grownCount += 1;
      } else {
        thirstyCount += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
  }
  state.day += 1;
  state.daysPlayed += 1;
  state.lastEvent = 'day';
  const next = seasonForDay(state.day);
  if (next.season.id !== season.id) {
    state.message = `Day ${state.day} — ${next.season.name} has arrived! ${next.season.note}.`;
  } else if (thirstyCount > 0 && grownCount === 0) {
    state.message = `Day ${state.day}. Nothing grew — the soil was dry. Water your crops!`;
  } else {
    state.message = `Day ${state.day}. ${grownCount} crop${grownCount === 1 ? '' : 's'} grew overnight${thirstyCount > 0 ? `, ${thirstyCount} stayed thirsty` : ''}.`;
  }
  return state.message;
}

/** Total coins the harvest basket would sell for right now. */
export function harvestBasketValue(state) {
  const { season } = seasonForDay(state.day);
  let total = 0;
  for (const cropId of Object.keys(state.harvest)) {
    const crop = cropById(cropId);
    if (crop) total += (state.harvest[cropId] ?? 0) * sellValueFor(crop, season.id);
  }
  return total;
}

/** Number of crops currently growing in the garden. */
export function growingCount(state) {
  let n = 0;
  for (const bed of state.beds) for (const plot of bed) if (plot.cropId) n += 1;
  return n;
}
