// Irrigation and soil moisture for Terraced Hillside Farm.
// Water is the game's memory: moisture stays in a bed from one day to the
// next, and water poured on a high terrace trickles downhill to the bed
// below it, so a well-watered top row feeds the whole hillside.

import { growthDays } from './crops.js';

export const TERRACES = 4; // rows, top (0) to bottom (3)
export const BEDS_PER_TERRACE = 4;
export const MOISTURE_MAX = 100;
export const WATERING_AMOUNT = 55; // what one pour of the can adds
export const TRICKLE_AMOUNT = 18; // what flows downhill each night
export const DRYING_PER_DAY = 22; // moisture a bed loses overnight
export const WILT_DAYS = 1; // dry days in a row before a crop wilts

export function makePlot(terrace, bed) {
  return {
    terrace,
    bed,
    crop: null, // crop id, or null for an empty bed
    stage: 0, // 0..4 growth stage
    growth: 0, // fractional days of growth banked
    moisture: 30,
    wilted: false,
    dryStreak: 0,
  };
}

export function makeFarm() {
  const plots = [];
  for (let t = 0; t < TERRACES; t++) {
    for (let b = 0; b < BEDS_PER_TERRACE; b++) plots.push(makePlot(t, b));
  }
  return plots;
}

export function plotAt(plots, terrace, bed) {
  return plots[terrace * BEDS_PER_TERRACE + bed];
}

// Pour the can on one bed. Returns the moisture gained.
export function waterPlot(plot) {
  const before = plot.moisture;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + WATERING_AMOUNT);
  if (plot.moisture > 0) plot.dryStreak = 0;
  return plot.moisture - before;
}

// Overnight step: beds dry out, wet beds trickle water downhill to the
// bed directly below them, and the channel refills the top terrace a little.
export function overnightMoisture(plots) {
  // Trickle first, top to bottom, so water really travels downhill.
  for (let t = 0; t < TERRACES - 1; t++) {
    for (let b = 0; b < BEDS_PER_TERRACE; b++) {
      const upper = plotAt(plots, t, b);
      const lower = plotAt(plots, t + 1, b);
      if (upper.moisture >= 60 && lower.moisture < MOISTURE_MAX) {
        const flow = Math.min(TRICKLE_AMOUNT, upper.moisture - 40, MOISTURE_MAX - lower.moisture);
        if (flow > 0) {
          upper.moisture -= flow;
          lower.moisture += flow;
        }
      }
    }
  }
  for (const plot of plots) {
    plot.moisture = Math.max(0, plot.moisture - DRYING_PER_DAY);
    // Hill beans hold water in the soil: a bed with beans dries slower.
    if (plot.crop === 'bean') plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + 8);
  }
}

// A crop grows one step when its bed holds enough water for its thirst.
// Returns 'grew' | 'thirsty' | 'wilted'.
export function overnightGrowth(plot, crop, seasonName) {
  if (!crop) return 'empty';
  if (plot.wilted) return 'wilted';
  if (plot.moisture < crop.thirst) {
    plot.dryStreak += 1;
    if (plot.dryStreak > WILT_DAYS) {
      plot.wilted = true;
      return 'wilted';
    }
    return 'thirsty';
  }
  plot.dryStreak = 0;
  const ripeDays = growthDays(crop, seasonName);
  plot.growth += 1;
  plot.stage = Math.min(4, Math.floor((plot.growth / ripeDays) * 4) + (plot.growth >= ripeDays ? 1 : 0));
  if (plot.growth >= ripeDays) plot.stage = 4;
  return 'grew';
}

export function isRipe(plot) {
  return plot.crop !== null && plot.stage >= 4 && !plot.wilted;
}

export function moistureWord(moisture) {
  if (moisture >= 70) return 'soaked';
  if (moisture >= 40) return 'moist';
  if (moisture >= 15) return 'dry';
  return 'parched';
}
