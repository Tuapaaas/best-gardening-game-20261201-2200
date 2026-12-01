// Sunpatch Hollow — boot and main loop. Reads ?shot=start|play|end for the
// deterministic screenshot states, wires mouse + keyboard to the garden
// rules, and redraws the canvas every animation frame.

import { CROP_LIST, cropById } from './crops.js';
import {
  buySeed,
  clearPlot,
  endDay,
  freshGameState,
  harvestPlot,
  plantSeedInPlot,
  sellAllHarvest,
  waterPlot,
} from './garden.js';
import { renderGarden, CANVAS_WIDTH, CANVAS_HEIGHT, endDayButtonRect, muteButtonRect, plotRect, seedRowRect, sellButtonRect, toolRowRect } from './render.js';
import { ensureAudio, isMuted, playGardenSound, toggleMute } from './audio.js';

const TOOL_KEYS = { 1: 'can', 2: 'trowel', 3: 'basket', 4: 'shovel' };

/** A tiny seeded random generator, so screenshot states are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plant one crop into a state at bed/plot with a growth age and moisture. */
function presetPlot(state, bed, plot, cropId, grown, moisture) {
  const target = state.beds[bed][plot];
  target.cropId = cropId;
  target.grown = grown;
  target.moisture = moisture;
}

/** The fresh-garden screenshot state: a few crops at varied growth stages. */
export function startShotState(seed) {
  const state = freshGameState();
  state.day = 3;
  state.coins = 24;
  state.selectedTool = 'can';
  state.selectedSeed = 'tomato';
  state.message = 'Day 3 of Spring — water the sprouts and plant something new!';
  presetPlot(state, 0, 0, 'lettuce', 1, 2);
  presetPlot(state, 0, 1, 'carrot', 1, 2);
  presetPlot(state, 0, 2, 'tomato', 1, 1);
  presetPlot(state, 0, 3, 'lettuce', 0, 2);
  presetPlot(state, 1, 0, 'sunflower', 2, 2);
  presetPlot(state, 1, 1, 'tomato', 2, 0);
  presetPlot(state, 1, 4, 'carrot', 2, 1);
  presetPlot(state, 2, 2, 'pumpkin', 1, 2);
  presetPlot(state, 2, 3, 'lettuce', 1, 2);
  presetPlot(state, 3, 5, 'frostberry', 1, 1);
  void seed;
  return state;
}

/** The mid-game screenshot state: watering can in hand, mixed growth, stocked basket. */
export function playShotState(seed) {
  const state = freshGameState();
  state.day = 5;
  state.coins = 41;
  state.earnedTotal = 38;
  state.harvestsTotal = 9;
  state.selectedTool = 'can';
  state.selectedSeed = 'sunflower';
  state.seeds = { lettuce: 2, carrot: 3, tomato: 2, sunflower: 2, pumpkin: 1, frostberry: 1 };
  state.harvest = { lettuce: 2, carrot: 3, tomato: 1, sunflower: 1, pumpkin: 0, frostberry: 0 };
  state.message = 'Day 5 of Spring — the tomatoes are ripe! Harvest them, then sell.';
  presetPlot(state, 0, 0, 'lettuce', 1, 2);
  presetPlot(state, 0, 1, 'carrot', 2, 2);
  presetPlot(state, 0, 2, 'tomato', 3, 1);
  presetPlot(state, 0, 3, 'tomato', 3, 2);
  presetPlot(state, 0, 4, 'sunflower', 2, 2);
  presetPlot(state, 0, 5, 'carrot', 1, 0);
  presetPlot(state, 1, 0, 'sunflower', 3, 2);
  presetPlot(state, 1, 1, 'tomato', 2, 2);
  presetPlot(state, 1, 2, 'pumpkin', 2, 1);
  presetPlot(state, 1, 3, 'lettuce', 1, 2);
  presetPlot(state, 1, 5, 'carrot', 2, 2);
  presetPlot(state, 2, 0, 'pumpkin', 3, 2);
  presetPlot(state, 2, 1, 'frostberry', 2, 1);
  presetPlot(state, 2, 2, 'tomato', 1, 0);
  presetPlot(state, 2, 4, 'sunflower', 1, 2);
  presetPlot(state, 3, 0, 'lettuce', 1, 2);
  presetPlot(state, 3, 3, 'carrot', 2, 2);
  presetPlot(state, 3, 5, 'pumpkin', 1, 1);
  void seed;
  return state;
}

/** The harvest-rich screenshot state: a ripe garden and a full basket. */
export function endShotState(seed) {
  const state = freshGameState();
  state.day = 7;
  state.coins = 96;
  state.earnedTotal = 86;
  state.harvestsTotal = 21;
  state.selectedTool = 'basket';
  state.selectedSeed = 'pumpkin';
  state.seeds = { lettuce: 1, carrot: 2, tomato: 1, sunflower: 1, pumpkin: 2, frostberry: 1 };
  state.harvest = { lettuce: 4, carrot: 5, tomato: 3, sunflower: 2, pumpkin: 1, frostberry: 1 };
  state.showSummary = true;
  state.message = 'Day 7 of Spring — harvest festival! Sell the basket before Summer.';
  presetPlot(state, 0, 0, 'lettuce', 1, 2);
  presetPlot(state, 0, 1, 'carrot', 2, 2);
  presetPlot(state, 0, 2, 'tomato', 3, 2);
  presetPlot(state, 0, 3, 'tomato', 3, 2);
  presetPlot(state, 0, 4, 'sunflower', 3, 2);
  presetPlot(state, 0, 5, 'carrot', 2, 1);
  presetPlot(state, 1, 0, 'sunflower', 3, 2);
  presetPlot(state, 1, 1, 'tomato', 3, 1);
  presetPlot(state, 1, 2, 'pumpkin', 4, 2);
  presetPlot(state, 1, 3, 'lettuce', 1, 2);
  presetPlot(state, 1, 4, 'carrot', 2, 2);
  presetPlot(state, 1, 5, 'pumpkin', 3, 2);
  presetPlot(state, 2, 0, 'pumpkin', 4, 2);
  presetPlot(state, 2, 1, 'frostberry', 3, 1);
  presetPlot(state, 2, 2, 'tomato', 3, 2);
  presetPlot(state, 2, 3, 'sunflower', 2, 2);
  presetPlot(state, 2, 4, 'carrot', 2, 2);
  presetPlot(state, 2, 5, 'lettuce', 1, 1);
  presetPlot(state, 3, 0, 'lettuce', 1, 2);
  presetPlot(state, 3, 1, 'carrot', 2, 2);
  presetPlot(state, 3, 2, 'tomato', 3, 2);
  presetPlot(state, 3, 3, 'sunflower', 3, 2);
  presetPlot(state, 3, 4, 'pumpkin', 4, 2);
  presetPlot(state, 3, 5, 'frostberry', 2, 1);
  void seed;
  return state;
}

/** Pick the starting state from the URL: ?shot=start|play|end, else a fresh game. */
export function stateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? 1) || 1;
  if (shot === 'start') return startShotState(seed);
  if (shot === 'play') return playShotState(seed);
  if (shot === 'end') return endShotState(seed);
  return freshGameState();
}

/** True when (x, y) lies inside rect `r`. */
function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Handle one canvas click at canvas coordinates (x, y). */
export function handleGardenClick(state, x, y) {
  ensureAudio();
  if (inside(x, y, muteButtonRect())) {
    toggleMute();
    state.muted = isMuted();
    return;
  }
  if (inside(x, y, endDayButtonRect())) {
    endDay(state);
    playGardenSound('day');
    return;
  }
  if (inside(x, y, sellButtonRect())) {
    const earned = sellAllHarvest(state);
    playGardenSound(earned > 0 ? 'sell' : 'error');
    return;
  }
  for (let i = 0; i < 4; i++) {
    if (inside(x, y, toolRowRect(i))) {
      state.selectedTool = ['can', 'trowel', 'basket', 'shovel'][i];
      state.message = `Picked up the ${['Watering Can', 'Trowel', 'Harvest Basket', 'Shovel'][i]}.`;
      playGardenSound('click');
      return;
    }
  }
  for (let i = 0; i < CROP_LIST.length; i++) {
    if (inside(x, y, seedRowRect(i))) {
      const crop = CROP_LIST[i];
      if (state.selectedSeed === crop.id) {
        buySeed(state, crop.id);
        playGardenSound(state.lastEvent === 'buy' ? 'buy' : 'error');
      } else {
        state.selectedSeed = crop.id;
        state.message = `Selected ${crop.name} seeds — plant with the Trowel.`;
        playGardenSound('click');
      }
      return;
    }
  }
  for (let b = 0; b < 4; b++) {
    for (let p = 0; p < 6; p++) {
      if (inside(x, y, plotRect(b, p))) {
        const tool = state.selectedTool;
        let before = state.message;
        if (tool === 'can') waterPlot(state, b, p);
        else if (tool === 'trowel') plantSeedInPlot(state, b, p);
        else if (tool === 'basket') harvestPlot(state, b, p);
        else clearPlot(state, b, p);
        const ok = state.message !== before || state.lastEvent !== 'error';
        playGardenSound(ok && state.lastEvent !== '' ? state.lastEvent : 'error');
        return;
      }
    }
  }
}

/** Handle one key press. */
export function handleGardenKey(state, key) {
  const lower = key.toLowerCase();
  if (TOOL_KEYS[key]) {
    state.selectedTool = TOOL_KEYS[key];
    playGardenSound('click');
    return;
  }
  if (lower === 'e') {
    endDay(state);
    playGardenSound('day');
  } else if (lower === 's') {
    const earned = sellAllHarvest(state);
    playGardenSound(earned > 0 ? 'sell' : 'error');
  } else if (lower === 'm') {
    toggleMute();
    state.muted = isMuted();
  }
}

/** Boot the game: find the canvas, build the state, wire input, start the loop. */
export function bootSunpatchHollow() {
  const canvas = document.getElementById('garden-canvas');
  const ctx = canvas.getContext('2d');
  const state = stateFromUrl();
  state.muted = false;
  const hover = { x: -1, y: -1 };
  const mouse = { x: -1, y: -1 };

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
    hover.x = mouse.x;
    hover.y = mouse.y;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.x = -1;
    mouse.y = -1;
    hover.x = -1;
    hover.y = -1;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    handleGardenClick(state, (event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handleGardenKey(state, event.key);
  });

  function frameLoop(time) {
    renderGarden(ctx, state, hover, mouse, time);
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
  window.__sunpatch = state;
  return state;
}

bootSunpatchHollow();
