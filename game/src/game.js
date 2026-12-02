// Terraced Hillside Farm — game state, input, the day cycle and the HUD.
// The farm is four stone terraces on a hillside. Water poured on a high
// terrace trickles downhill, moisture carries between days, and each crop
// keeps its own schedule and season window.

import { CROPS, CROP_ORDER, SEASONS, seasonOfDay, canGrowHere, harvestYield, cropForSeason } from './crops.js';
import {
  makeFarm, plotAt, waterPlot, overnightMoisture, overnightGrowth, isRipe,
  TERRACES, BEDS_PER_TERRACE,
} from './irrigation.js';
import { drawFarm, plotFromPoint, bedRect, CANVAS_W, CANVAS_H } from './render.js';
import { playPlant, playWater, playHarvest, playDay, playSell, playError } from './audio.js';

const canvas = document.getElementById('farm');
const ctx = canvas.getContext('2d');

const state = {
  day: 6,
  coins: 86,
  seasonGoal: 120,
  earnedThisSeason: 0,
  goalMetThisSeason: false,
  seeds: { rice: 6, pepper: 4, bean: 3 },
  harvest: { rice: 0, pepper: 0, bean: 0 },
  plots: makeFarm(),
  tool: 'water',
  selectedSeed: 'rice',
  farmer: { x: 420, y: 300 },
  hover: null,
  droplets: [],
  wateringUntil: 0,
  demoWater: false,
  seasonName: 'Summer',
  dayInSeason: 6,
};

let toastTimer = 0;

function $(id) { return document.getElementById(id); }

function showToast(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function showSeasonBanner(title, sub) {
  const banner = $('seasonBanner');
  banner.innerHTML = '';
  const strong = document.createElement('div');
  strong.textContent = title;
  const small = document.createElement('small');
  small.textContent = sub;
  banner.append(strong, small);
  banner.hidden = false;
  window.setTimeout(() => { banner.hidden = true; }, 2600);
}

// ---------- HUD ----------

function renderCalendar() {
  const cal = $('calendar');
  cal.innerHTML = '';
  const { seasonIndex, dayInSeason } = seasonOfDay(state.day);
  SEASONS.forEach((season, si) => {
    const col = document.createElement('div');
    col.className = 'season-col' + (si === seasonIndex ? ' current' : '');
    const head = document.createElement('h3');
    head.textContent = season.name;
    const days = document.createElement('div');
    days.className = 'days';
    for (let d = 1; d <= season.days; d++) {
      const dot = document.createElement('span');
      dot.className = 'day';
      dot.textContent = String(d);
      const absoluteDay = si * 7 + d;
      if (absoluteDay < state.day) dot.classList.add('done');
      if (si === seasonIndex && d === dayInSeason) dot.classList.add('today');
      days.appendChild(dot);
    }
    const star = document.createElement('div');
    star.className = 'star';
    const bonus = cropForSeason(season.name);
    star.textContent = bonus ? '★ ' + bonus.name : '';
    col.append(head, days, star);
    cal.appendChild(col);
  });
  $('seasonNote').textContent = SEASONS[seasonIndex].note;
}

function renderSeeds() {
  const list = $('seedList');
  list.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const card = document.createElement('div');
    card.className = 'seed-card' + (state.selectedSeed === id ? ' selected' : '');
    card.tabIndex = 0;
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = crop.color;
    const mid = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'seed-name';
    name.textContent = crop.name;
    const info = document.createElement('div');
    info.className = 'seed-info';
    info.textContent = `${crop.blurb} · ${crop.seedPrice}c each`;
    mid.append(name, info);
    const count = document.createElement('span');
    count.className = 'seed-count';
    count.textContent = `×${state.seeds[id]}`;
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'buy-btn';
    buy.textContent = `Buy 3 · ${crop.seedPrice * 3}c`;
    buy.addEventListener('click', (event) => {
      event.stopPropagation();
      buySeeds(id);
    });
    card.append(dot, mid, count, buy);
    card.addEventListener('click', () => selectSeed(id));
    list.appendChild(card);
  }
}

function renderHarvest() {
  const list = $('harvestList');
  list.innerHTML = '';
  let total = 0;
  let value = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    total += n;
    value += n * CROPS[id].sellPrice;
    const row = document.createElement('div');
    row.className = 'harvest-row';
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = CROPS[id].color;
    const name = document.createElement('span');
    name.className = 'crop-name';
    name.textContent = CROPS[id].name;
    const val = document.createElement('span');
    val.className = 'crop-value';
    val.textContent = `${CROPS[id].sellPrice}c each`;
    const count = document.createElement('span');
    count.className = 'crop-count';
    count.textContent = `×${n}`;
    row.append(dot, name, val, count);
    list.appendChild(row);
  }
  if (total === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-note';
    empty.textContent = 'Nothing harvested yet — ripe crops glow gold.';
    list.appendChild(empty);
  }
  const sell = $('sellBtn');
  sell.disabled = total === 0;
  sell.textContent = total === 0 ? 'Sell harvest (S)' : `Sell harvest · ${value}c (S)`;
}

function renderTop() {
  const { season, dayInSeason } = seasonOfDay(state.day);
  state.seasonName = season.name;
  state.dayInSeason = dayInSeason;
  $('seasonName').textContent = season.name;
  $('dayLabel').textContent = `Day ${state.day} · Day ${dayInSeason} of ${season.name} · Year 1`;
  $('coinsValue').textContent = String(state.coins);
  $('goalLabel').textContent = `Season goal: ${state.earnedThisSeason}/${state.seasonGoal}c`;
  $('inHandTool').textContent =
    state.tool === 'water' ? 'Watering Can' : state.tool === 'plant' ? `${CROPS[state.selectedSeed].name} Seeds` : 'Harvest Basket';
  for (const tool of ['plant', 'water', 'harvest']) {
    $(`tool${tool[0].toUpperCase()}${tool.slice(1)}`).classList.toggle('active', state.tool === tool);
  }
}

function renderAll() {
  renderTop();
  renderCalendar();
  renderSeeds();
  renderHarvest();
}

// ---------- Actions ----------

function selectSeed(id) {
  state.selectedSeed = id;
  state.tool = 'plant';
  renderAll();
}

function setTool(tool) {
  state.tool = tool;
  renderAll();
}

function buySeeds(id) {
  const crop = CROPS[id];
  const price = crop.seedPrice * 3;
  if (state.coins < price) {
    showToast(`Not enough coins for ${crop.name} seeds — sell some harvest first.`);
    playError();
    return;
  }
  state.coins -= price;
  state.seeds[id] += 3;
  showToast(`Bought 3 ${crop.name} seeds for ${price} coins.`);
  playSell();
  renderAll();
}

function plantAt(plot) {
  const crop = CROPS[state.selectedSeed];
  if (plot.crop) {
    showToast('That bed is already planted.');
    playError();
    return;
  }
  if (state.seeds[crop.id] <= 0) {
    showToast(`No ${crop.name} seeds left — buy more below.`);
    playError();
    return;
  }
  if (!canGrowHere(crop, state.seasonName)) {
    showToast(`${crop.name} does not grow in ${state.seasonName} — check the calendar.`);
    playError();
    return;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.growth = 0;
  plot.wilted = false;
  plot.dryStreak = 0;
  playPlant();
  showToast(`Planted ${crop.name} — ripe in about ${crop.daysToRipe} watered days.`);
  renderAll();
}

function waterAt(plot) {
  const gained = waterPlot(plot);
  const r = bedRect(plot.terrace, plot.bed);
  state.farmer.x = r.x + r.w / 2 - 40;
  state.farmer.y = r.y + r.h + 6;
  state.wateringUntil = performance.now() + 900;
  spawnDroplets(r.x + r.w / 2 + 8, r.y + 18);
  playWater();
  showToast(gained > 0 ? `Watered the bed (+${gained} moisture). It trickles downhill tonight.` : 'That bed is already soaked.');
  renderAll();
}

function harvestAt(plot) {
  if (!plot.crop) {
    showToast('Nothing planted in that bed.');
    playError();
    return;
  }
  if (plot.wilted) {
    plot.crop = null;
    plot.stage = 0;
    plot.growth = 0;
    plot.wilted = false;
    showToast('Cleared a wilted crop — the bed is ready to plant again.');
    renderAll();
    return;
  }
  if (!isRipe(plot)) {
    showToast(`${CROPS[plot.crop].name} is not ripe yet — keep it watered.`);
    playError();
    return;
  }
  const crop = CROPS[plot.crop];
  const yieldCount = harvestYield(crop, state.seasonName);
  state.harvest[crop.id] += yieldCount;
  const r = bedRect(plot.terrace, plot.bed);
  state.farmer.x = r.x + r.w / 2 - 40;
  state.farmer.y = r.y + r.h + 6;
  plot.crop = null;
  plot.stage = 0;
  plot.growth = 0;
  playHarvest();
  showToast(`Harvested ${yieldCount} × ${crop.name} — sell it from the harvest inventory.`);
  renderAll();
}

function sellHarvest() {
  let total = 0;
  let value = 0;
  for (const id of CROP_ORDER) {
    total += state.harvest[id];
    value += state.harvest[id] * CROPS[id].sellPrice;
    state.harvest[id] = 0;
  }
  if (total === 0) return;
  state.coins += value;
  state.earnedThisSeason += value;
  playSell();
  showToast(`Sold ${total} crops for ${value} coins.`);
  checkSeasonGoal();
  renderAll();
}

function checkSeasonGoal() {
  if (!state.goalMetThisSeason && state.earnedThisSeason >= state.seasonGoal) {
    state.goalMetThisSeason = true;
    state.coins += 20;
    showToast(`Season goal met! The village pays a +20 coin bonus.`);
  }
}

function endDay() {
  const before = seasonOfDay(state.day);
  let grew = 0;
  let wilted = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const result = overnightGrowth(plot, CROPS[plot.crop], state.seasonName);
    if (result === 'grew') grew += 1;
    if (result === 'wilted') wilted += 1;
  }
  overnightMoisture(state.plots);
  state.day += 1;
  const after = seasonOfDay(state.day);
  playDay();
  if (after.seasonIndex !== before.seasonIndex) {
    state.earnedThisSeason = 0;
    state.goalMetThisSeason = false;
    state.seasonGoal = 120 + (Math.floor((state.day - 1) / 28) * 30);
    showSeasonBanner(`${after.season.name} has arrived`, after.season.note);
  }
  const parts = [];
  if (grew > 0) parts.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (wilted > 0) parts.push(`${wilted} wilted in the dry`);
  showToast(`Night falls — day ${state.day} begins. ${parts.join(', ') || 'The beds rest.'}`);
  checkSeasonGoal();
  renderAll();
}

function spawnDroplets(x, y) {
  const now = performance.now();
  for (let i = 0; i < 7; i++) {
    state.droplets.push({ x: x - 14 + i * 5, y: y + (i % 3) * 4, born: now - i * 60 });
  }
  if (state.droplets.length > 40) state.droplets.splice(0, state.droplets.length - 40);
}

// ---------- Input ----------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  const hit = plotFromPoint(p.x, p.y);
  if (!hit) return;
  const plot = plotAt(state.plots, hit.terrace, hit.bed);
  if (state.tool === 'plant') plantAt(plot);
  else if (state.tool === 'water') waterAt(plot);
  else harvestAt(plot);
});

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  state.hover = plotFromPoint(p.x, p.y);
});

canvas.addEventListener('mouseleave', () => { state.hover = null; });

document.querySelectorAll('.tool').forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});
$('endDayBtn').addEventListener('click', endDay);
$('sellBtn').addEventListener('click', sellHarvest);

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); endDay(); }
  else if (event.key === 'w' || event.key === 'W') setTool('water');
  else if (event.key === 'h' || event.key === 'H') setTool('harvest');
  else if (event.key === 's' || event.key === 'S') sellHarvest();
  else if (event.key === '1') selectSeed('rice');
  else if (event.key === '2') selectSeed('pepper');
  else if (event.key === '3') selectSeed('bean');
});

// ---------- Screenshot presets ----------
// ?shot=cover | harvest | season — deterministic farm states so the game's
// own screenshots show a complete game: multi-stage beds, the watering can
// in the farmer's hand, both inventories, and the season calendar.

function setPlot(terrace, bed, crop, stage, moisture, wilted = false) {
  const plot = plotAt(state.plots, terrace, bed);
  plot.crop = crop;
  plot.stage = stage;
  plot.growth = crop ? (stage / 4) * CROPS[crop].daysToRipe : 0;
  plot.moisture = moisture;
  plot.wilted = wilted;
  plot.dryStreak = 0;
}

function applyShotPreset(shot) {
  state.plots = makeFarm();
  if (shot === 'cover') {
    // Day 10 of Summer: rice and peppers at every stage, can in hand.
    state.day = 10;
    state.coins = 86;
    state.earnedThisSeason = 74;
    state.seeds = { rice: 6, pepper: 4, bean: 3 };
    state.harvest = { rice: 5, pepper: 3, bean: 0 };
    setPlot(0, 0, 'rice', 4, 82);
    setPlot(0, 1, 'rice', 3, 64);
    setPlot(0, 2, 'pepper', 4, 78);
    setPlot(0, 3, 'rice', 2, 48);
    setPlot(1, 0, 'pepper', 3, 70);
    setPlot(1, 1, 'rice', 1, 58);
    setPlot(1, 2, 'pepper', 2, 44);
    setPlot(1, 3, 'rice', 0, 36);
    setPlot(2, 0, 'rice', 1, 52);
    setPlot(2, 1, 'pepper', 4, 84);
    setPlot(2, 2, 'rice', 4, 76);
    setPlot(2, 3, 'pepper', 1, 40);
    setPlot(3, 0, 'pepper', 0, 30);
    setPlot(3, 1, 'rice', 3, 66);
    setPlot(3, 2, 'pepper', 2, 46);
    setPlot(3, 3, 'rice', 2, 12, false);
    state.plots[3 * BEDS_PER_TERRACE + 3].moisture = 8;
    state.tool = 'water';
    state.selectedSeed = 'rice';
    state.farmer = { x: 300, y: 312 };
    state.demoWater = true;
  } else if (shot === 'harvest') {
    // Day 13 of Summer: a full hillside ready to pick, basket in hand.
    state.day = 13;
    state.coins = 154;
    state.earnedThisSeason = 118;
    state.seeds = { rice: 2, pepper: 2, bean: 5 };
    state.harvest = { rice: 12, pepper: 9, bean: 2 };
    setPlot(0, 0, 'rice', 4, 74);
    setPlot(0, 1, 'pepper', 4, 72);
    setPlot(0, 2, 'rice', 4, 70);
    setPlot(0, 3, 'pepper', 4, 68);
    setPlot(1, 0, 'rice', 4, 66);
    setPlot(1, 1, 'rice', 3, 60);
    setPlot(1, 2, 'pepper', 4, 71);
    setPlot(1, 3, 'rice', 4, 64);
    setPlot(2, 0, 'pepper', 4, 69);
    setPlot(2, 1, 'rice', 4, 62);
    setPlot(2, 2, 'pepper', 3, 55);
    setPlot(2, 3, 'rice', 2, 50);
    setPlot(3, 0, 'rice', 4, 58);
    setPlot(3, 1, 'pepper', 4, 60);
    setPlot(3, 2, 'rice', 1, 44);
    setPlot(3, 3, 'pepper', 0, 38);
    state.tool = 'harvest';
    state.selectedSeed = 'pepper';
    state.farmer = { x: 300, y: 192 };
  } else if (shot === 'season') {
    // Day 15, first day of Autumn: the season turns, beans go in.
    state.day = 15;
    state.coins = 132;
    state.earnedThisSeason = 0;
    state.seeds = { rice: 1, pepper: 0, bean: 8 };
    state.harvest = { rice: 3, pepper: 1, bean: 0 };
    setPlot(0, 0, 'bean', 2, 66);
    setPlot(0, 1, 'bean', 1, 60);
    setPlot(0, 2, 'bean', 0, 54);
    setPlot(0, 3, 'bean', 2, 62);
    setPlot(1, 0, 'bean', 1, 58);
    setPlot(1, 1, 'bean', 0, 50);
    setPlot(1, 2, null, 0, 30);
    setPlot(1, 3, 'bean', 1, 48);
    setPlot(2, 0, 'rice', 4, 20, true);
    setPlot(2, 1, 'bean', 0, 46);
    setPlot(2, 2, null, 0, 22);
    setPlot(2, 3, 'bean', 2, 56);
    setPlot(3, 0, null, 0, 18);
    setPlot(3, 1, 'bean', 1, 44);
    setPlot(3, 2, null, 0, 26);
    setPlot(3, 3, 'bean', 0, 40);
    state.tool = 'water';
    state.selectedSeed = 'bean';
    state.farmer = { x: 300, y: 192 };
    state.demoWater = true;
    window.setTimeout(() => showSeasonBanner('Autumn has arrived', SEASONS[2].note), 300);
  }
}

// ---------- Main loop ----------

function frame(now) {
  if (state.demoWater) {
    state.wateringUntil = now + 1000;
    if (state.droplets.length < 8 || now % 500 < 20) {
      const fx = state.farmer.x + 46;
      const fy = state.farmer.y + 12;
      state.droplets.push({ x: fx, y: fy, born: now });
    }
  }
  state.droplets = state.droplets.filter((d) => now - d.born < 600);
  drawFarm(ctx, { ...state, dayLabel: `· Day ${state.day}` }, now);
  window.requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(shot);
renderAll();
window.requestAnimationFrame(frame);
