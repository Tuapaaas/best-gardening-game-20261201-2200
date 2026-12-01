// Sunpatch Hollow — the renderer: draws the whole game on one canvas. The
// garden beds are the hero; the watering can, the seed and harvest
// inventories and the season calendar stay on screen in every frame so every
// screenshot shows the complete game.

import { CROP_LIST, cropById, growthStageFor, sellValueFor } from './crops.js';
import { SEASON_LIST, seasonForDay } from './seasons.js';
import { growingCount, harvestBasketValue } from './garden.js';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

const CREAM = '#fdf3d0';
const PANEL = '#fff8e2';
const INK = '#3d2b1f';
const BROWN = '#5b3a1e';
const WOOD = '#a9713f';
const SOIL_DRY = '#b07a45';
const SOIL_WET = '#6f4525';
const GRASS = '#8fbf6f';
const GREEN_DARK = '#33512f';
const GOLD = '#f9c74f';
const TERRA = '#c4622d';

const TOOLS = [
  { id: 'can', key: '1', name: 'Watering Can', hint: 'Click a plot to water it' },
  { id: 'trowel', key: '2', name: 'Trowel (Plant)', hint: 'Click a plot to plant the chosen seed' },
  { id: 'basket', key: '3', name: 'Harvest Basket', hint: 'Click a ripe crop to harvest it' },
  { id: 'shovel', key: '4', name: 'Shovel', hint: 'Click a plot to clear it back to soil' },
];

/** A rounded rectangle path on `ctx`. */
export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The screen rectangle of a plot (bed 0-3, plot 0-5). */
export function plotRect(bed, plot) {
  const bedX = 244 + (bed % 2) * 408;
  const bedY = 76 + Math.floor(bed / 2) * 342;
  const px = bedX + 14 + (plot % 3) * 122;
  const py = bedY + 40 + Math.floor(plot / 3) * 140;
  return { x: px, y: py, w: 110, h: 128 };
}

/** The screen rectangle of a tool row in the left panel. */
export function toolRowRect(index) {
  return { x: 12, y: 108 + index * 52, w: 208, h: 46 };
}

/** The screen rectangle of a seed row in the left panel. */
export function seedRowRect(index) {
  return { x: 12, y: 352 + index * 58, w: 208, h: 52 };
}

/** The screen rectangle of the End Day button. */
export function endDayButtonRect() {
  return { x: 1092, y: 12, w: 176, h: 40 };
}

/** The screen rectangle of the Sell All button. */
export function sellButtonRect() {
  return { x: 1060, y: 300, w: 208, h: 34 };
}

/** The screen rectangle of the mute button. */
export function muteButtonRect() {
  return { x: 1216, y: 766, w: 52, h: 26 };
}

/** Draw a little watering can, centred at (cx, cy), scaled by `s`. */
export function drawWateringCan(ctx, cx, cy, s, bodyColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = bodyColor;
  roundedRect(ctx, -16, -8, 30, 20, 6);
  ctx.fill();
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(26, -12);
  ctx.lineTo(30, -8);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fillStyle = bodyColor;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.quadraticCurveTo(-26, -10, -24, 2);
  ctx.quadraticCurveTo(-22, 8, -16, 6);
  ctx.stroke();
  ctx.fillStyle = '#7ec8e3';
  ctx.beginPath();
  ctx.arc(30, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a trowel icon, centred at (cx, cy), scaled by `s`. */
export function drawTrowel(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9ced6';
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(8, -2);
  ctx.lineTo(-2, 10);
  ctx.lineTo(-12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = WOOD;
  roundedRect(ctx, -14, 8, 8, 16, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Draw a harvest basket icon, centred at (cx, cy), scaled by `s`. */
export function drawBasket(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#d9a05b';
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(16, -2);
  ctx.lineTo(12, 12);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -2, 12, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#d62828';
  ctx.beginPath();
  ctx.arc(-6, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(5, -7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a shovel icon, centred at (cx, cy), scaled by `s`. */
export function drawShovel(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.rotate(0.5);
  ctx.fillStyle = '#c9ced6';
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(6, -16);
  ctx.lineTo(8, 0);
  ctx.quadraticCurveTo(0, 10, -8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = WOOD;
  roundedRect(ctx, -3, -2, 6, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Draw the icon for a tool id. */
export function drawToolIcon(ctx, toolId, cx, cy, s) {
  if (toolId === 'can') drawWateringCan(ctx, cx, cy, s, '#4f9db8');
  else if (toolId === 'trowel') drawTrowel(ctx, cx, cy, s);
  else if (toolId === 'basket') drawBasket(ctx, cx, cy, s);
  else drawShovel(ctx, cx, cy, s);
}

/** Draw one crop at a growth stage, centred at (cx, baseY), sized by `s`. */
export function drawCropPlant(ctx, crop, stage, cx, baseY, s, time) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  ctx.strokeStyle = crop.leaf;
  ctx.fillStyle = crop.leaf;
  ctx.lineWidth = 3;
  if (stage === 'seed') {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-6, -2], [2, -5], [6, -1]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const sway = Math.sin(time / 900 + cx) * (stage === 'mature' ? 2 : 1);
  const height = stage === 'sprout' ? 16 : stage === 'growing' ? 30 : 42;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, -height / 2, sway, -height);
  ctx.stroke();
  const leafSize = stage === 'sprout' ? 7 : stage === 'growing' ? 10 : 12;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * leafSize * 0.7, -height * 0.55, leafSize, leafSize * 0.45, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'growing' || stage === 'mature') {
    ctx.beginPath();
    ctx.ellipse(0, -height * 0.85, leafSize, leafSize * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'mature') {
    ctx.fillStyle = crop.fruit;
    ctx.strokeStyle = 'rgba(61,43,31,0.5)';
    ctx.lineWidth = 1;
    const fy = -height - 4;
    if (crop.fruitShape === 'carrot') {
      ctx.beginPath();
      ctx.moveTo(-5, fy - 4);
      ctx.lineTo(5, fy - 4);
      ctx.lineTo(0, fy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (crop.fruitShape === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(0, fy + 2, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, fy - 8);
      ctx.lineTo(0, fy - 12);
      ctx.stroke();
    } else if (crop.fruitShape === 'sunflower') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 10, fy + Math.sin(a) * 10, 5, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4226';
      ctx.beginPath();
      ctx.arc(0, fy, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.fruitShape === 'berry') {
      for (const [dx, dy] of [[-6, 0], [5, -3], [0, 4]]) {
        ctx.beginPath();
        ctx.arc(dx, fy + dy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (crop.fruitShape === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, fy, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      for (const [dx, dy] of [[-7, 0], [7, -2], [0, 5]]) {
        ctx.beginPath();
        ctx.arc(dx, fy + dy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    const tw = (time / 400 + cx) % (Math.PI * 2);
    if (Math.sin(tw) > 0.6) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(14, fy - 10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Draw the top bar: title, coins, day, season calendar and End Day button. */
export function drawTopBar(ctx, state) {
  const { season, dayInSeason } = seasonForDay(state.day);
  ctx.fillStyle = GREEN_DARK;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpatch Hollow', 16, 33);
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`🪙 ${state.coins} coins`, 268, 33);
  ctx.fillStyle = CREAM;
  ctx.fillText(`Day ${state.day}`, 420, 33);
  // Season calendar strip: 7 day cells + season name.
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(season.name, 520, 22);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe8c9';
  ctx.fillText('Season calendar', 520, 44);
  for (let i = 0; i < season.days; i++) {
    const x = 648 + i * 34;
    const done = i < dayInSeason - 1;
    const today = i === dayInSeason - 1;
    ctx.fillStyle = today ? GOLD : done ? season.accent : 'rgba(255,255,255,0.18)';
    roundedRect(ctx, x, 16, 28, 32, 6);
    ctx.fill();
    ctx.fillStyle = today || done ? INK : '#d9e8d2';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 14, 33);
  }
  ctx.textAlign = 'left';
  // End Day button.
  const btn = endDayButtonRect();
  ctx.fillStyle = TERRA;
  roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏰ End Day  (E)', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.textAlign = 'left';
}

/** Draw the left panel: tools in hand and the seed shop. */
export function drawLeftPanel(ctx, state, hover) {
  ctx.fillStyle = PANEL;
  roundedRect(ctx, 8, 72, 224, 684, 12);
  ctx.fill();
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🛠  Tools  (keys 1–4)', 20, 96);
  TOOLS.forEach((tool, i) => {
    const r = toolRowRect(i);
    const selected = state.selectedTool === tool.id;
    const isHover = hover && hover.x >= r.x && hover.x <= r.x + r.w && hover.y >= r.y && hover.y <= r.y + r.h;
    ctx.fillStyle = selected ? '#ffe9a8' : isHover ? '#f3e3c2' : '#fff';
    roundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? TERRA : '#d8c49a';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + 26, r.y + 23, 0.9);
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(tool.name, r.x + 50, r.y + 19);
    ctx.fillStyle = '#7a6a55';
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillText(`key ${tool.key}`, r.x + 50, r.y + 36);
    if (selected) {
      ctx.fillStyle = TERRA;
      ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('IN HAND ✓', r.x + r.w - 10, r.y + 36);
      ctx.textAlign = 'left';
    }
  });
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🌱  Seed Shop', 20, 336);
  CROP_LIST.forEach((crop, i) => {
    const r = seedRowRect(i);
    const owned = state.seeds[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    const isHover = hover && hover.x >= r.x && hover.x <= r.x + r.w && hover.y >= r.y && hover.y <= r.y + r.h;
    ctx.fillStyle = selected ? '#e3f2d3' : isHover ? '#f3e3c2' : '#fff';
    roundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#588157' : '#d8c49a';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawCropPlant(ctx, crop, 'mature', r.x + 24, r.y + 42, 0.55, 0);
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const inSeason = crop.favouriteSeason === seasonForDay(state.day).season.id;
    ctx.fillText(crop.name + (inSeason ? ' ★' : ''), r.x + 46, r.y + 18);
    ctx.fillStyle = '#7a6a55';
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillText(`${crop.days}d · ${crop.seedPrice}🪙 · sells ${crop.sellPrice}🪙`, r.x + 46, r.y + 36);
    ctx.fillStyle = owned > 0 ? '#2d6a4f' : '#b3261e';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, r.x + r.w - 10, r.y + 28);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#7a6a55';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText('Click a seed to choose it,', 20, 716);
  ctx.fillText('then plant with the Trowel.', 20, 732);
}

/** Draw one garden bed with its six plots. */
export function drawGardenBed(ctx, state, bedIndex, time) {
  const bedX = 244 + (bedIndex % 2) * 408;
  const bedY = 76 + Math.floor(bedIndex / 2) * 342;
  ctx.fillStyle = WOOD;
  roundedRect(ctx, bedX, bedY, 384, 330, 14);
  ctx.fill();
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`Bed ${bedIndex + 1}`, bedX + 16, bedY + 24);
  ctx.fillStyle = '#e8cfa8';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  const bed = state.beds[bedIndex];
  const ripe = bed.filter((p) => p.cropId && growthStageFor(cropById(p.cropId), p.grown) === 'mature').length;
  ctx.fillText(ripe > 0 ? `${ripe} ripe — harvest with the basket!` : 'Rich soil, ready to plant', bedX + 90, bedY + 24);
  for (let p = 0; p < 6; p++) {
    const plot = bed[p];
    const r = plotRect(bedIndex, p);
    ctx.fillStyle = plot.moisture > 0 ? SOIL_WET : SOIL_DRY;
    roundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (plot.moisture > 0) {
      ctx.fillStyle = '#7ec8e3';
      ctx.font = '13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧', r.x + r.w - 6, r.y + r.h - 10);
      ctx.textAlign = 'left';
    }
    if (plot.cropId) {
      const crop = cropById(plot.cropId);
      const stage = growthStageFor(crop, plot.grown);
      drawCropPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1, time);
      ctx.textAlign = 'center';
      if (stage === 'mature') {
        ctx.fillStyle = GOLD;
        ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
        ctx.fillText('★ RIPE ★', r.x + r.w / 2, r.y + 18);
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
        ctx.fillText(crop.name, r.x + r.w / 2, r.y + r.h - 8);
      } else {
        ctx.fillStyle = '#fff3d6';
        ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
        ctx.fillText(crop.name, r.x + r.w / 2, r.y + 18);
        ctx.fillStyle = '#5b3a1e';
        ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
        ctx.fillText(`${plot.grown}/${crop.days}d`, r.x + r.w / 2, r.y + r.h - 8);
      }
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(255,243,214,0.55)';
      ctx.font = '12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty plot', r.x + r.w / 2, r.y + r.h / 2);
      ctx.textAlign = 'left';
    }
  }
}

/** Draw the right panel: harvest basket, season bonuses and the season goal. */
export function drawRightPanel(ctx, state, hover) {
  const { season } = seasonForDay(state.day);
  ctx.fillStyle = PANEL;
  roundedRect(ctx, 1056, 72, 216, 684, 12);
  ctx.fill();
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🧺  Harvest Basket', 1068, 96);
  let y = 112;
  for (const crop of CROP_LIST) {
    const n = state.harvest[crop.id] ?? 0;
    ctx.fillStyle = n > 0 ? INK : '#a08b74';
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.name, 1068, y);
    ctx.textAlign = 'right';
    ctx.fillText(`×${n}  ·  ${sellValueFor(crop, season.id)}🪙`, 1260, y);
    ctx.textAlign = 'left';
    y += 22;
  }
  const btn = sellButtonRect();
  const value = harvestBasketValue(state);
  const isHover = hover && hover.x >= btn.x && hover.x <= btn.x + btn.w && hover.y >= btn.y && hover.y <= btn.y + btn.h;
  ctx.fillStyle = value > 0 ? (isHover ? '#3f7a52' : '#2d6a4f') : '#9a938a';
  roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `Sell All — ${value} coins  (S)` : 'Sell All  (S)', btn.x + btn.w / 2, btn.y + 23);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText(`☀️  ${season.name} — in season`, 1068, 372);
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#5b4632';
  const inSeason = CROP_LIST.filter((c) => c.favouriteSeason === season.id);
  let sy = 394;
  for (const crop of inSeason) {
    ctx.fillText(`★ ${crop.name}: 2× growth, +50%`, 1068, sy);
    sy += 20;
  }
  ctx.fillText(season.note + '.', 1068, sy + 4);
  sy += 30;
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🎯  Season Goal', 1068, sy + 20);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#5b4632';
  const goal = 120;
  ctx.fillText(`Earn ${goal} coins this season.`, 1068, sy + 42);
  ctx.fillText(`Earned so far: ${state.earnedTotal} coins.`, 1068, sy + 62);
  ctx.fillText(`Harvests: ${state.harvestsTotal} · Growing: ${growingCount(state)}`, 1068, sy + 82);
  ctx.fillStyle = '#d8c49a';
  roundedRect(ctx, 1068, sy + 94, 192, 14, 7);
  ctx.fill();
  ctx.fillStyle = GOLD;
  roundedRect(ctx, 1068, sy + 94, Math.min(192, (192 * state.earnedTotal) / goal), 14, 7);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🗓  The Year', 1068, sy + 142);
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#5b4632';
  const yearShort = { spring: 'lettuce & carrots', summer: 'tomatoes & sunflowers', autumn: 'pumpkins', winter: 'frostberries' };
  let yy = sy + 162;
  for (const s of SEASON_LIST) {
    ctx.fillStyle = s.id === season.id ? s.accent : '#a08b74';
    ctx.beginPath();
    ctx.arc(1076, yy - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b4632';
    ctx.fillText(`${s.name} — ${yearShort[s.id]}`, 1088, yy);
    yy += 20;
  }
}

/** Draw the bottom bar: the message line and the hint line. */
export function drawBottomBar(ctx, state, muted) {
  ctx.fillStyle = GREEN_DARK;
  ctx.fillRect(0, 764, CANVAS_WIDTH, 36);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(state.message, 16, 786);
  const mute = muteButtonRect();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundedRect(ctx, mute.x, mute.y, mute.w, mute.h, 6);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? '🔇 Mute' : '🔊 Sound', mute.x + mute.w / 2, mute.y + 18);
  ctx.textAlign = 'left';
}

/** Draw the season-summary ribbon used by the end screenshot. */
export function drawSeasonSummary(ctx, state) {
  const { season } = seasonForDay(state.day);
  ctx.fillStyle = 'rgba(51,81,47,0.94)';
  roundedRect(ctx, 300, 76, 680, 44, 12);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🌻 ${season.name} harvest festival — ${state.harvestsTotal} harvests · ${state.earnedTotal} coins earned!`, 640, 94);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = CREAM;
  ctx.fillText('Every bed is ripe. Sell the basket, then plant for next season!', 640, 112);
  ctx.textAlign = 'left';
}

/** Draw one whole frame of the game. */
export function renderGarden(ctx, state, hover, mouse, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#cfe8c9';
  ctx.fillRect(0, 64, CANVAS_WIDTH, 700);
  // A sunny sky strip behind the beds, with soft clouds and grass tufts.
  ctx.fillStyle = '#a8d8a0';
  ctx.fillRect(232, 64, 824, 700);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy] of [[330, 100], [700, 92], [960, 116]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy + 4, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GRASS;
  for (let x = 240; x < 1056; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 764);
    ctx.lineTo(x + 8, 748);
    ctx.lineTo(x + 16, 764);
    ctx.fill();
  }
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state, hover);
  for (let b = 0; b < 4; b++) drawGardenBed(ctx, state, b, time);
  drawRightPanel(ctx, state, hover);
  if (state.showSummary) drawSeasonSummary(ctx, state);
  drawBottomBar(ctx, state, state.muted);
  // The tool in hand follows the mouse over the garden.
  if (mouse && mouse.x >= 232 && mouse.x <= 1056 && mouse.y >= 64 && mouse.y <= 764) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(255,248,226,0.9)';
    ctx.beginPath();
    ctx.arc(mouse.x + 26, mouse.y - 20, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = BROWN;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawToolIcon(ctx, state.selectedTool, mouse.x + 26, mouse.y - 20, 0.85);
    ctx.restore();
  }
}
