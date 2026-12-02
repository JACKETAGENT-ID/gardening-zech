// Canvas drawing for Terraced Hillside Farm: stone terraces, the irrigation
// channel, crops at every growth stage, and the farmer with the watering can.

import { CROPS } from './crops.js';
import { TERRACES, BEDS_PER_TERRACE, plotAt, moistureWord } from './irrigation.js';

export const CANVAS_W = 880;
export const CANVAS_H = 600;

// Geometry of the farm, shared with the click handler in game.js.
export const CHANNEL_W = 64;
export const FARM_X = 84;
export const TERRACE_H = 130;
export const TERRACE_TOP = 40;
export const BED_W = 182;
export const BED_H = 96;
export const BED_GAP = 10;

export function bedRect(terrace, bed) {
  const x = FARM_X + bed * (BED_W + BED_GAP);
  const y = TERRACE_TOP + terrace * TERRACE_H + 30;
  return { x, y, w: BED_W, h: BED_H };
}

export function plotFromPoint(px, py) {
  for (let t = 0; t < TERRACES; t++) {
    for (let b = 0; b < BEDS_PER_TERRACE; b++) {
      const r = bedRect(t, b);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { terrace: t, bed: b };
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFarm(ctx, state, now) {
  drawSky(ctx, state);
  drawChannel(ctx, now);
  for (let t = 0; t < TERRACES; t++) drawTerrace(ctx, state, t, now);
  drawFarmer(ctx, state, now);
  drawDroplets(ctx, state, now);
}

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#ffe9b0');
  sky.addColorStop(0.5, '#f7d99a');
  sky.addColorStop(1, '#eec27f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun.
  ctx.fillStyle = '#f7b733';
  ctx.beginPath();
  ctx.arc(812, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(247,183,51,0.25)';
  ctx.beginPath();
  ctx.arc(812, 52, 44, 0, Math.PI * 2);
  ctx.fill();
  // Distant hills.
  ctx.fillStyle = '#a8c686';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(220, 60, 460, 140);
  ctx.quadraticCurveTo(660, 200, CANVAS_W, 120);
  ctx.lineTo(CANVAS_W, 220);
  ctx.lineTo(0, 220);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fb573';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(300, 140, 620, 205);
  ctx.quadraticCurveTo(760, 230, CANVAS_W, 190);
  ctx.lineTo(CANVAS_W, 260);
  ctx.lineTo(0, 260);
  ctx.closePath();
  ctx.fill();
  // Farm title painted on the hillside.
  ctx.fillStyle = '#5a3a1a';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TERRACE ' + (state.dayLabel || ''), FARM_X, 24);
}

function drawChannel(ctx, now) {
  // Stone-lined irrigation channel down the left edge; water flows downhill.
  ctx.fillStyle = '#9c7a54';
  roundRect(ctx, 8, 30, CHANNEL_W - 8, CANVAS_H - 60, 10);
  ctx.fill();
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, 16, 36, CHANNEL_W - 24, CANVAS_H - 72, 8);
  ctx.fill();
  // Flowing sparkles.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const speed = (now / 900) % 1;
  for (let i = 0; i < 9; i++) {
    const y = 44 + (((i * 67 + speed * 560) % 560) | 0);
    ctx.beginPath();
    ctx.arc(34 + (i % 2) * 8, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff7e8';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.save();
  ctx.translate(30, CANVAS_H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('IRRIGATION CHANNEL', 0, 4);
  ctx.restore();
}

function drawTerrace(ctx, state, terrace, now) {
  const y = TERRACE_TOP + terrace * TERRACE_H;
  // Stone retaining wall.
  ctx.fillStyle = '#b4552d';
  roundRect(ctx, FARM_X - 8, y, (BED_W + BED_GAP) * BEDS_PER_TERRACE - BED_GAP + 16, 26, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(FARM_X + 6 + i * 96, y + 5, 2, 16);
  }
  ctx.fillStyle = '#fff7e8';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TERRACE ' + (terrace + 1), FARM_X + 2, y + 18);
  // Terrace grass strip.
  ctx.fillStyle = terrace % 2 === 0 ? '#7fb069' : '#74a65f';
  ctx.fillRect(FARM_X - 8, y + 26, (BED_W + BED_GAP) * BEDS_PER_TERRACE - BED_GAP + 16, TERRACE_H - 30);
  for (let b = 0; b < BEDS_PER_TERRACE; b++) drawBed(ctx, state, terrace, b, now);
}

function drawBed(ctx, state, terrace, bed, now) {
  const plot = plotAt(state.plots, terrace, bed);
  const r = bedRect(terrace, bed);
  const wet = plot.moisture / 100;
  // Soil: darker and richer the wetter it is.
  const soil = `rgb(${Math.round(122 - wet * 40)}, ${Math.round(84 - wet * 22)}, ${Math.round(52 - wet * 12)})`;
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  // Moisture sheen.
  if (wet > 0.55) {
    ctx.fillStyle = 'rgba(74,144,217,0.28)';
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
    ctx.fill();
  }
  // Hover / selected highlight.
  if (state.hover && state.hover.terrace === terrace && state.hover.bed === bed) {
    ctx.strokeStyle = '#fff7e8';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
  if (plot.crop) drawCrop(ctx, plot, r, now);
  // Moisture meter + stage tag under the bed.
  const meterY = r.y + r.h + 4;
  ctx.fillStyle = 'rgba(58,42,24,0.75)';
  roundRect(ctx, r.x, meterY, r.w, 9, 4);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 40 ? '#4a90d9' : '#d97b2f';
  roundRect(ctx, r.x, meterY, Math.max(4, (r.w * plot.moisture) / 100), 9, 4);
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  const tag = plot.crop
    ? `${CROPS[plot.crop].name} · ${plot.wilted ? 'WILTED' : ['Seed', 'Sprout', 'Young', 'Budding', 'RIPE'][plot.stage]}`
    : `Empty · ${moistureWord(plot.moisture)}`;
  ctx.fillText(tag, r.x + 2, meterY + 20);
}

function drawCrop(ctx, plot, r, now) {
  const crop = CROPS[plot.crop];
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 10;
  const plants = 4;
  for (let i = 0; i < plants; i++) {
    const x = r.x + 26 + i * ((r.w - 52) / (plants - 1));
    drawPlant(ctx, crop, plot, x, baseY, now, i);
  }
  if (plot.stage >= 4 && !plot.wilted) {
    // Ripe glow so ripe beds read at a glance, kept subtle.
    const pulse = 0.5 + 0.5 * Math.sin(now / 350);
    ctx.fillStyle = `rgba(255,215,80,${0.12 + pulse * 0.12})`;
    ctx.beginPath();
    ctx.arc(cx, baseY - 34, 18 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlant(ctx, crop, plot, x, baseY, now, i) {
  const sway = Math.sin(now / 700 + i * 1.3 + plot.terrace) * 2;
  ctx.strokeStyle = plot.wilted ? '#8a6a3a' : crop.sproutColor;
  ctx.fillStyle = plot.wilted ? '#8a6a3a' : crop.sproutColor;
  ctx.lineWidth = 3;
  if (plot.stage === 0) {
    // Seeds in the soil.
    ctx.fillStyle = '#e8d5ae';
    ctx.beginPath();
    ctx.arc(x, baseY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const h = [0, 16, 30, 42, 52][plot.stage];
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + sway, baseY - h / 2, x + sway * 1.5, baseY - h);
  ctx.stroke();
  // Leaves.
  const leaf = (dx, dy, len) => {
    ctx.beginPath();
    ctx.ellipse(x + dx, baseY + dy, len, 5, dx > 0 ? -0.5 : 0.5, 0, Math.PI * 2);
    ctx.fill();
  };
  if (plot.stage >= 1) { leaf(-7, -8, 8); leaf(7, -10, 8); }
  if (plot.stage >= 2) { leaf(-9, -20, 10); leaf(9, -22, 10); }
  if (plot.stage >= 3) {
    ctx.fillStyle = plot.wilted ? '#8a6a3a' : '#fff7e8';
    ctx.beginPath();
    ctx.arc(x + sway, baseY - h - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.stage >= 4 && !plot.wilted) {
    // The ripe crop itself, recognisable per crop.
    if (crop.id === 'rice') {
      ctx.strokeStyle = '#e8c832';
      ctx.lineWidth = 3;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(x + sway, baseY - h);
        ctx.quadraticCurveTo(x + sway + k * 8, baseY - h - 10, x + sway + k * 12, baseY - h - 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8c832';
      ctx.beginPath();
      ctx.arc(x + sway - 12, baseY - h - 16, 3.5, 0, Math.PI * 2);
      ctx.arc(x + sway, baseY - h - 18, 3.5, 0, Math.PI * 2);
      ctx.arc(x + sway + 12, baseY - h - 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'pepper') {
      ctx.fillStyle = '#e2482e';
      ctx.beginPath();
      ctx.arc(x - 6 + sway, baseY - h + 4, 7, 0, Math.PI * 2);
      ctx.arc(x + 7 + sway, baseY - h + 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb069';
      ctx.fillRect(x - 8 + sway, baseY - h - 2, 4, 3);
      ctx.fillRect(x + 5 + sway, baseY - h - 4, 4, 3);
    } else {
      // Hill beans: hanging pods.
      ctx.fillStyle = '#7a5a2e';
      ctx.beginPath();
      ctx.ellipse(x - 6 + sway, baseY - h + 8, 4, 9, 0.3, 0, Math.PI * 2);
      ctx.ellipse(x + 7 + sway, baseY - h + 6, 4, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (plot.wilted) {
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - h - 4);
    ctx.lineTo(x + 8, baseY - h + 6);
    ctx.stroke();
  }
}

function drawFarmer(ctx, state, now) {
  const f = state.farmer;
  const x = f.x;
  const y = f.y;
  const bob = Math.sin(now / 400) * 1.5;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8); ctx.lineTo(x - 7, y + 26);
  ctx.moveTo(x + 5, y + 8); ctx.lineTo(x + 7, y + 26);
  ctx.stroke();
  // Body (terracotta shirt).
  ctx.fillStyle = '#b4552d';
  roundRect(ctx, x - 12, y - 8 + bob, 24, 18, 6);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 16 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c832';
  ctx.beginPath();
  ctx.ellipse(x, y - 22 + bob, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a521';
  ctx.fillRect(x - 8, y - 30 + bob, 16, 8);
  // Arm + WATERING CAN, always in hand.
  const watering = state.tool === 'water' && state.wateringUntil > now;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 4 + bob);
  ctx.lineTo(x + 24, y + 2 + bob);
  ctx.stroke();
  // The can: blue body, spout pointing down at the bed.
  ctx.fillStyle = '#3b82c4';
  roundRect(ctx, x + 20, y - 6 + bob, 20, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#2f6ea8';
  ctx.beginPath();
  ctx.moveTo(x + 38, y + 2 + bob);
  ctx.lineTo(x + 48, y + 12 + bob);
  ctx.lineTo(x + 44, y + 14 + bob);
  ctx.lineTo(x + 34, y + 6 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f6ea8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x + 30, y - 8 + bob, 5, Math.PI, 0);
  ctx.stroke();
  if (watering) {
    ctx.fillStyle = '#7fb6e4';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('glug glug…', x + 44, y + 2 + bob);
  }
  // Name tag.
  ctx.fillStyle = 'rgba(58,42,24,0.85)';
  roundRect(ctx, x - 26, y + 32, 52, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FARMER Z', x, y + 43);
}

function drawDroplets(ctx, state, now) {
  if (!state.droplets) return;
  ctx.fillStyle = '#7fb6e4';
  for (const d of state.droplets) {
    const age = (now - d.born) / 500;
    if (age < 0 || age > 1) continue;
    ctx.beginPath();
    ctx.arc(d.x + Math.sin(age * 9) * 3, d.y + age * 46, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
