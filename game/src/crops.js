// Lumina Greenhouse — what a planted crop is and how it grows.
// A planting is plain data: which crop, how far along it is, and how much
// water is left in its pod. Growth only moves while the pod is watered, and
// the season sets the speed, so the calendar is a real choice, not decor.
import { CONFIG, cropById, growthRate } from './config.js';

// A fresh planting: stage 0 (a seed), no growth yet, a full tank of water
// only after the player waters it — planting alone does not water.
export function newPlanting(cropId) {
  return {
    cropId,
    growth: 0, // 0..1 across all stages of the crop
    water: 0, // 0..100; growth pauses at 0
    watered: false,
  };
}

// The growth stage of a planting, 0 for a seed up to stages - 1 for mature.
export function stageOf(planting) {
  const crop = cropById(planting.cropId);
  if (!crop) return 0;
  const stage = Math.floor(planting.growth * crop.stages);
  return Math.min(crop.stages - 1, stage);
}

// True when the planting has finished every stage and can be harvested.
export function isReady(planting) {
  return planting.growth >= 1;
}

// Seconds of watered growth still needed to finish this planting.
export function secondsLeft(planting, season) {
  const crop = cropById(planting.cropId);
  if (!crop) return 0;
  const total = crop.stages * crop.secondsPerStage;
  const remaining = total * (1 - planting.growth);
  return remaining / growthRate(crop, season);
}

// Advance one planting by dt seconds. Water drains while the crop grows; a
// dry pod holds still. Returns true when the planting became ready on this step.
export function growPlanting(planting, dt, season) {
  const crop = cropById(planting.cropId);
  if (!crop || isReady(planting)) return false;
  if (planting.water <= 0) {
    planting.watered = false;
    return false;
  }
  const total = crop.stages * crop.secondsPerStage;
  planting.growth = Math.min(1, planting.growth + (dt * growthRate(crop, season)) / total);
  planting.water = Math.max(0, planting.water - (dt / CONFIG.WATER_DRAIN_SECONDS) * 100);
  planting.watered = planting.water > 0;
  return isReady(planting);
}

// Water a pod to full. Returns false when the pod is already full.
export function waterPlanting(planting) {
  if (planting.water >= 100) return false;
  planting.water = 100;
  planting.watered = true;
  return true;
}

// The coins a harvest pays, from the crop's own value.
export function harvestCoins(planting) {
  const crop = cropById(planting.cropId);
  return crop ? crop.coins : 0;
}
