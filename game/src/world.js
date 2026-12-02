// Lumina Greenhouse — the garden's state and rules.
// The world holds everything a save file would: the pods, the seed and
// harvest inventories, the coins, the day and the season. It knows no Phaser
// objects at all, so the rules can be read and tested on their own. The scene
// drains world.events after each action to play the matching effect.
import { CONFIG, cropById, seasonForDay } from './config.js';
import { growPlanting, isReady, newPlanting, waterPlanting } from './crops.js';
import { randPick } from './random.js';

export class World {
  constructor(random) {
    this.random = random;
    this.events = []; // drained by the scene: { type, ... }
    this.reset();
  }

  reset() {
    // Eight empty hydroponic pods, two rows of four.
    this.pods = Array.from({ length: CONFIG.POD_COLS * CONFIG.POD_ROWS }, () => ({
      planting: null,
    }));
    // A starter stock so the first planting is possible at once.
    this.seeds = { fern: 3, bulb: 2, orchid: 1 };
    this.harvested = { fern: 0, bulb: 0, orchid: 0 };
    this.coins = 0;
    this.day = 1;
    this.dayT = 0; // seconds into the current day
    this.over = false; // the run ended (day 20 passed)
    this.won = false; // coins reached the goal before the end
    this.events = [];
  }

  get season() {
    return seasonForDay(this.day);
  }

  get dayProgress() {
    return Math.min(1, this.dayT / CONFIG.DAY_SECONDS);
  }

  // ---- actions the player takes ----

  // Plant a seed in an empty pod. Returns a reason string on failure, else null.
  plant(podIndex, cropId) {
    if (this.over) return 'The run is over.';
    const pod = this.pods[podIndex];
    if (!pod) return 'No such pod.';
    if (pod.planting) return 'That pod is already planted.';
    if ((this.seeds[cropId] ?? 0) <= 0) return `No ${cropId} seeds left.`;
    const crop = cropById(cropId);
    if (!crop) return 'No such crop.';
    this.seeds[cropId] -= 1;
    pod.planting = newPlanting(cropId);
    this.events.push({ type: 'planted', podIndex, cropId });
    return null;
  }

  // Water a planted pod. Returns a reason string on failure, else null.
  water(podIndex) {
    if (this.over) return 'The run is over.';
    const pod = this.pods[podIndex];
    if (!pod) return 'No such pod.';
    if (!pod.planting) return 'Nothing planted there yet.';
    if (isReady(pod.planting)) return 'It is ready — harvest it instead.';
    if (!waterPlanting(pod.planting)) return 'Already full of water.';
    this.events.push({ type: 'watered', podIndex });
    return null;
  }

  // Harvest a ready crop. Returns a reason string on failure, else null.
  harvest(podIndex) {
    if (this.over) return 'The run is over.';
    const pod = this.pods[podIndex];
    if (!pod) return 'No such pod.';
    if (!pod.planting) return 'Nothing planted there yet.';
    if (!isReady(pod.planting)) return 'Not ready yet — keep it watered.';
    const crop = cropById(pod.planting.cropId);
    this.harvested[pod.planting.cropId] += 1;
    this.coins += crop.coins;
    pod.planting = null;
    this.events.push({ type: 'harvested', podIndex, cropId: crop.id, coins: crop.coins });
    if (this.coins >= CONFIG.COIN_GOAL) {
      this.won = true;
      this.over = true;
      this.events.push({ type: 'won' });
    }
    return null;
  }

  // ---- the clock ----

  // Advance the clock by dt seconds: grow watered crops, drain water, and
  // roll the day over when its seconds run out.
  update(dt) {
    if (this.over) return;
    this.dayT += dt;
    for (let i = 0; i < this.pods.length; i += 1) {
      const planting = this.pods[i].planting;
      if (!planting) continue;
      if (growPlanting(planting, dt, this.season)) {
        this.events.push({ type: 'ready', podIndex: i, cropId: planting.cropId });
      }
    }
    if (this.dayT >= CONFIG.DAY_SECONDS) this.nextDay();
  }

  // End the current day at once (the Next Day button and the N key).
  nextDay() {
    if (this.over) return;
    this.day += 1;
    this.dayT = 0;
    if (this.day > CONFIG.TOTAL_DAYS) {
      this.over = true;
      this.won = this.coins >= CONFIG.COIN_GOAL;
      this.events.push({ type: this.won ? 'won' : 'lost' });
      return;
    }
    // Each morning the greenhouse delivers two fresh seed packets.
    const delivered = [];
    for (let i = 0; i < CONFIG.SEEDS_PER_DAY; i += 1) {
      const crop = randPick(this.random, CONFIG.CROPS);
      this.seeds[crop.id] += 1;
      delivered.push(crop.id);
    }
    this.events.push({ type: 'newday', day: this.day, delivered, season: this.season.id });
  }

  // A one-line summary for the status line and the tests.
  summary() {
    const planted = this.pods.filter((p) => p.planting).length;
    const ready = this.pods.filter((p) => p.planting && isReady(p.planting)).length;
    return {
      day: this.day,
      season: this.season.id,
      coins: this.coins,
      planted,
      ready,
      seeds: { ...this.seeds },
      harvested: { ...this.harvested },
      over: this.over,
      won: this.won,
    };
  }
}
