// Lumina Greenhouse — deterministic screenshot staging.
// A shot is a named game state reached through the URL (?shot=overview), so
// the four screenshots are real renders of the game's own code, frozen
// mid-play, and reproducible from the same seed. The clock is held still in
// shot mode, so the staged state is exactly what the screenshot shows.
import { CONFIG, cropById } from './config.js';
import { newPlanting } from './crops.js';

// Put a planting in a pod at a given stage (0..stages-1, or 'ready'), with a
// water level of 0 (dry) or 100 (full).
function setPod(scene, index, cropId, stage, water) {
  const crop = cropById(cropId);
  const planting = newPlanting(cropId);
  if (stage === 'ready') {
    planting.growth = 1;
  } else {
    planting.growth = (stage + 0.5) / crop.stages;
  }
  planting.water = water;
  planting.watered = water > 0;
  scene.world.pods[index].planting = planting;
}

// Set the day, the inventories and the coins in one call.
function setRun(scene, day, dayT, seeds, harvest, coins) {
  const w = scene.world;
  w.day = day;
  w.dayT = dayT;
  w.seeds = { ...seeds };
  w.harvested = { ...harvest };
  w.coins = coins;
}

export function stageShot(scene, name) {
  const w = scene.world;
  const ui = scene.ui;
  // A clean slate: no leftover events from the welcome toast or the clock.
  w.events = [];

  if (name === 'overview') {
    // Day 3 of Spring: seven pods at different stages, one empty, one ready.
    setRun(scene, 3, 12, { fern: 4, bulb: 3, orchid: 2 }, { fern: 2, bulb: 1, orchid: 0 }, 24);
    setPod(scene, 0, 'fern', 1, 100);
    setPod(scene, 1, 'fern', 0, 100);
    setPod(scene, 2, 'bulb', 1, 100);
    setPod(scene, 3, 'bulb', 2, 100);
    setPod(scene, 4, 'orchid', 0, 0);
    setPod(scene, 5, 'orchid', 2, 100);
    // Pod 6 stays empty.
    setPod(scene, 7, 'fern', 'ready', 100);
    ui.setSelected('seed:fern');
    return;
  }

  if (name === 'watering') {
    // Day 6 of Summer: the can is held over a dry Sun-Bulb, droplets falling.
    setRun(scene, 6, 6, { fern: 2, bulb: 4, orchid: 1 }, { fern: 1, bulb: 0, orchid: 0 }, 12);
    setPod(scene, 0, 'bulb', 1, 0); // the dry target, top-left pod
    setPod(scene, 1, 'fern', 1, 100);
    setPod(scene, 2, 'bulb', 0, 100);
    setPod(scene, 3, 'orchid', 1, 100);
    setPod(scene, 4, 'fern', 'ready', 100);
    // Pod 5 stays empty.
    setPod(scene, 6, 'bulb', 2, 100);
    setPod(scene, 7, 'orchid', 0, 0);
    ui.setSelected('can');
    // Park the can cursor over the dry pod and keep droplets falling there.
    const rect = scene.podRect(0);
    ui.moveCanCursor(rect.centerX + 10, rect.y + 60);
    scene.add.particles(rect.centerX + 30, rect.y + 40, 'dot', {
      speed: { min: 140, max: 220 },
      angle: { min: 55, max: 125 },
      scale: { start: 0.9, end: 0.4 },
      alpha: { start: 1, end: 0.4 },
      tint: 0x6ec6ff,
      lifespan: 600,
      quantity: 2,
      frequency: 45,
      emitting: true,
    }).setDepth(7);
    return;
  }

  if (name === 'harvest') {
    // Day 11 of Autumn: a Void-Orchid was just harvested, the toast is up,
    // the inventory shows seeds above and a full harvest below.
    setRun(scene, 11, 18, { fern: 3, bulb: 2, orchid: 2 }, { fern: 3, bulb: 2, orchid: 1 }, 68);
    setPod(scene, 0, 'orchid', 'ready', 100);
    setPod(scene, 1, 'fern', 1, 100);
    setPod(scene, 2, 'bulb', 2, 100);
    setPod(scene, 3, 'orchid', 3, 100);
    setPod(scene, 4, 'bulb', 'ready', 100);
    // Pod 5 stays empty.
    setPod(scene, 6, 'fern', 2, 100);
    setPod(scene, 7, 'orchid', 1, 0);
    ui.setSelected('seed:orchid');
    ui.toast('Harvest Complete! +25 coins', 0xff3df0, true);
    return;
  }

  if (name === 'calendar') {
    // Day 13 of Autumn: the glowing marker sits between the Autumn leaf and
    // the Winter flake, two days from the season change.
    setRun(scene, 13, 20, { fern: 2, bulb: 3, orchid: 3 }, { fern: 2, bulb: 1, orchid: 1 }, 61);
    setPod(scene, 0, 'fern', 2, 100);
    setPod(scene, 1, 'bulb', 3, 100);
    setPod(scene, 2, 'orchid', 2, 100);
    setPod(scene, 3, 'fern', 1, 0);
    setPod(scene, 4, 'orchid', 4, 100);
    setPod(scene, 5, 'bulb', 1, 100);
    setPod(scene, 6, 'fern', 'ready', 100);
    setPod(scene, 7, 'orchid', 0, 100);
    ui.setSelected('seed:bulb');
    return;
  }

  // An unknown shot name stages nothing; the game just plays.
  void w;
}
