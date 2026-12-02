// Lumina Greenhouse — the Phaser scene.
// The garden is eight hydroponic pods in two rows of four. The scene draws
// the greenhouse, the pods and their crops, takes the mouse and keyboard,
// and runs the clock. The rules live in world.js; the chrome lives in ui.js.
// This file only wires them together and paints what they say.
import { CONFIG, cropById } from './config.js';
import { mulberry32 } from './random.js';
import { World } from './world.js';
import { UI } from './ui.js';
import { drawCrop, glowHalo } from './art.js';
import { isReady, stageOf } from './crops.js';
import { stageShot } from './shots.js';

const POD_GAP_X = 16;
const POD_GAP_Y = 24;
const GARDEN_X = CONFIG.PANEL_W;
const GARDEN_W = CONFIG.WIDTH - CONFIG.PANEL_W;

class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
    this.shotMode = false;
    this.shotName = null;
  }

  init(data) {
    // The seed and the shot come from the URL (?shot=overview&seed=1337),
    // which is how the screenshots are staged and how a run is reproduced.
    // A caller that starts the scene with data may override either.
    const params = new URLSearchParams(window.location.search);
    this.seed = Number(data.seed ?? params.get('seed') ?? 1337);
    this.shotName = data.shot ?? params.get('shot');
    this.shotMode = !!this.shotName;
    this.lastTime = undefined;
  }

  create() {
    this.random = mulberry32(this.seed);
    this.world = new World(this.random);
    this.drawBackground();
    this.makeDotTexture();
    this.podG = this.add.graphics().setDepth(5);
    this.ui = new UI(this, this.world, {
      onSelectSeed: (id) => this.selectSeed(id),
      onSelectCan: () => this.selectCan(),
      onNextDay: () => this.nextDay(),
    });
    this.setupInput();
    this.buildEndScreen();
    // The staged shot, if the URL asked for one (?shot=overview&seed=1337).
    if (this.shotName) stageShot(this, this.shotName);
    this.ui.refresh();
    // The welcome hint only in live play; a staged shot keeps its own frame clean.
    if (!this.shotName) this.ui.toast('Plant a seed, water it, harvest when it glows.', 0x2ee6ff);
    window.__lumina = { scene: this, world: this.world, ui: this.ui, config: CONFIG };
  }

  // ---- static background ----

  drawBackground() {
    const g = this.add.graphics().setDepth(0);
    // A deep navy gradient in bands, dark at the top, a touch lighter below.
    const bands = 12;
    for (let i = 0; i < bands; i += 1) {
      const t = i / (bands - 1);
      const r = Math.round(11 + 8 * t);
      const gg = Math.round(18 + 10 * t);
      const b = Math.round(32 + 14 * t);
      g.fillStyle(Phaser.Display.Color.GetColor(r, gg, b), 1);
      g.fillRect(0, (CONFIG.HEIGHT / bands) * i, CONFIG.WIDTH, CONFIG.HEIGHT / bands + 1);
    }
    // Greenhouse ribs: faint vertical beams across the garden.
    g.lineStyle(2, 0x1d2f4d, 0.8);
    for (let x = GARDEN_X + 60; x < CONFIG.WIDTH; x += 130) {
      g.lineBetween(x, CONFIG.TOP_BAR_H, x, CONFIG.HEIGHT);
    }
    // A glowing pipe along the top of the garden, feeding the pods.
    g.lineStyle(3, 0x2ee6ff, 0.35);
    g.lineBetween(GARDEN_X + 8, CONFIG.TOP_BAR_H + 10, CONFIG.WIDTH - 8, CONFIG.TOP_BAR_H + 10);
    g.fillStyle(0x2ee6ff, 0.5);
    for (let x = GARDEN_X + 40; x < CONFIG.WIDTH; x += 130) {
      g.fillCircle(x, CONFIG.TOP_BAR_H + 10, 3);
    }
  }

  makeDotTexture() {
    if (this.textures.exists('dot')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 7);
    g.generateTexture('dot', 16, 16);
    g.destroy();
  }

  // ---- pod layout ----

  podRect(index) {
    const col = index % CONFIG.POD_COLS;
    const row = Math.floor(index / CONFIG.POD_COLS);
    const gridW = CONFIG.POD_COLS * CONFIG.POD_W + (CONFIG.POD_COLS - 1) * POD_GAP_X;
    const x0 = GARDEN_X + (GARDEN_W - gridW) / 2;
    const y0 = CONFIG.TOP_BAR_H + 22;
    return new Phaser.Geom.Rectangle(
      x0 + col * (CONFIG.POD_W + POD_GAP_X),
      y0 + row * (CONFIG.POD_H + POD_GAP_Y),
      CONFIG.POD_W,
      CONFIG.POD_H,
    );
  }

  podAt(x, y) {
    for (let i = 0; i < this.world.pods.length; i += 1) {
      if (this.podRect(i).contains(x, y)) return i;
    }
    return -1;
  }

  // ---- drawing the pods, every frame ----

  drawPods(time) {
    const g = this.podG;
    g.clear();
    const w = this.world;
    for (let i = 0; i < w.pods.length; i += 1) {
      const rect = this.podRect(i);
      const planting = w.pods[i].planting;
      const cx = rect.centerX;
      const baseY = rect.y + 196;
      // The tray.
      const rim = planting ? cropById(planting.cropId).color : 0x33415e;
      const ready = planting && isReady(planting);
      g.fillStyle(0x16213a, 1);
      g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 12);
      g.lineStyle(ready ? 3 : 2, rim, ready ? 0.9 : 0.8);
      g.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 12);
      if (ready) {
        const pulse = 0.22 + 0.13 * Math.sin(time * 0.008);
        glowHalo(g, cx, baseY - 70, 78, cropById(planting.cropId).color, pulse);
      }
      // The water channel at the bottom of the tray.
      g.fillStyle(0x0d1b2a, 1);
      g.fillRoundedRect(rect.x + 14, rect.y + rect.height - 34, rect.width - 28, 18, 6);
      if (planting) {
        const fillW = (rect.width - 28) * (planting.water / 100);
        g.fillStyle(planting.water > 0 ? 0x2e9bff : 0x33415e, 1);
        if (fillW > 0) g.fillRoundedRect(rect.x + 14, rect.y + rect.height - 34, fillW, 18, 6);
      }
      // The pod number, small and out of the way.
      g.fillStyle(0x93a5c4, 0.7);
      g.fillCircle(rect.x + 18, rect.y + 18, 9);
      // The crop itself, or the empty-pod hint.
      if (planting) {
        const crop = cropById(planting.cropId);
        const stage = stageOf(planting);
        drawCrop(g, planting.cropId, cx, baseY, 150, stage, time / 1000);
        // Stage pips under the crop.
        for (let sIdx = 0; sIdx < crop.stages; sIdx += 1) {
          const px = cx + (sIdx - (crop.stages - 1) / 2) * 18;
          g.fillStyle(sIdx <= stage ? crop.color : 0x33415e, 1);
          g.fillCircle(px, baseY + 14, 5);
        }
        if (ready) {
          const pulse = 0.7 + 0.3 * Math.sin(time * 0.01);
          g.fillStyle(0xffffff, pulse);
          g.fillRoundedRect(cx - 42, rect.y + 10, 84, 24, 8);
          // The label is drawn as text below (see readyLabels).
        } else if (planting.water <= 0) {
          g.fillStyle(0xffb020, 0.95);
          g.fillRoundedRect(cx - 30, rect.y + 10, 60, 24, 8);
        }
      } else {
        g.lineStyle(2, 0x33415e, 0.9);
        g.strokeCircle(cx, baseY - 70, 26);
        g.lineStyle(2, 0x93a5c4, 0.8);
        g.lineBetween(cx - 10, baseY - 70, cx + 10, baseY - 70);
        g.lineBetween(cx, baseY - 80, cx, baseY - 60);
      }
    }
    this.updatePodLabels();
  }

  // Text labels on pods (READY! / DRY) live as text objects so they stay crisp.
  updatePodLabels() {
    if (!this.podLabels) {
      this.podLabels = this.world.pods.map(() => this.add.text(0, 0, '', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#0d1b2a',
      }).setOrigin(0.5).setDepth(6));
    }
    this.world.pods.forEach((pod, i) => {
      const label = this.podLabels[i];
      const rect = this.podRect(i);
      if (pod.planting && isReady(pod.planting)) {
        label.setText('READY!').setPosition(rect.centerX, rect.y + 22).setVisible(true);
      } else if (pod.planting && pod.planting.water <= 0) {
        label.setText('DRY').setColor('#0d1b2a').setPosition(rect.centerX, rect.y + 22).setVisible(true);
      } else {
        label.setVisible(false);
      }
    });
  }

  // ---- input ----

  setupInput() {
    this.input.on('pointerdown', (pointer) => {
      if (this.world.over) return;
      const x = pointer.x;
      const y = pointer.y;
      // Clicks on the panel and the top bar belong to the UI zones.
      if (x < CONFIG.PANEL_W || y < CONFIG.TOP_BAR_H) return;
      const podIndex = this.podAt(x, y);
      if (podIndex === -1) return;
      this.clickPod(podIndex, x, y);
    });
    this.input.on('pointermove', (pointer) => {
      this.ui.moveCanCursor(pointer.x, pointer.y);
    });
    this.input.keyboard.on('keydown-ONE', () => this.selectSeed('fern'));
    this.input.keyboard.on('keydown-TWO', () => this.selectSeed('bulb'));
    this.input.keyboard.on('keydown-THREE', () => this.selectSeed('orchid'));
    this.input.keyboard.on('keydown-C', () => this.selectCan());
    this.input.keyboard.on('keydown-N', () => this.nextDay());
    this.input.keyboard.on('keydown-R', () => {
      if (this.world.over) this.restart();
    });
  }

  selectSeed(id) {
    if (this.world.over) return;
    this.ui.setSelected(`seed:${id}`);
  }

  selectCan() {
    if (this.world.over) return;
    this.ui.setSelected('can');
  }

  nextDay() {
    if (this.world.over) return;
    const before = this.world.day;
    this.world.nextDay();
    if (this.world.day !== before && !this.world.over) {
      this.ui.refresh();
    }
    this.drainEvents();
  }

  restart() {
    this.world.reset();
    this.endScreen.setVisible(false);
    this.ui.setSelected('seed:fern');
    this.ui.refresh();
    this.ui.toast('A new season begins. Plant something!', 0x2ee6ff);
  }

  clickPod(podIndex, x, y) {
    const w = this.world;
    const pod = w.pods[podIndex];
    if (pod.planting && isReady(pod.planting)) {
      const err = w.harvest(podIndex);
      if (err) this.ui.toast(err, 0xff8a3d);
      this.drainEvents();
      return;
    }
    if (this.ui.selected === 'can') {
      const err = w.water(podIndex);
      if (err) {
        this.ui.toast(err, 0xff8a3d);
      } else {
        this.waterBurst(x, y);
      }
      this.drainEvents();
      return;
    }
    const seedId = this.ui.selected.startsWith('seed:') ? this.ui.selected.slice(5) : null;
    if (seedId) {
      const err = w.plant(podIndex, seedId);
      if (err) this.ui.toast(err, 0xff8a3d);
      this.drainEvents();
      return;
    }
    this.ui.toast('Select a seed or the watering can first.', 0xff8a3d);
  }

  // ---- effects ----

  waterBurst(x, y) {
    // Droplets falling from the can into the pod. Depth 7 puts them above
    // the pod trays (depth 5), which would otherwise hide them.
    this.add.particles(x, y - 70, 'dot', {
      speed: { min: 120, max: 220 },
      angle: { min: 55, max: 125 },
      scale: { start: 0.9, end: 0.4 },
      alpha: { start: 1, end: 0.4 },
      tint: 0x6ec6ff,
      lifespan: 650,
      quantity: 2,
      frequency: 40,
      emitting: true,
      duration: 700,
    }).setDepth(7);
  }

  harvestBurst(x, y, color) {
    this.add.particles(x, y - 60, 'dot', {
      speed: { min: 60, max: 220 },
      angle: { min: 0, max: 360 },
      scale: { start: 1, end: 0.2 },
      alpha: { start: 1, end: 0 },
      tint: color,
      lifespan: 800,
      quantity: 16,
      emitting: false,
    }).setDepth(7).explode(18);
  }

  drainEvents() {
    const w = this.world;
    const events = w.events.splice(0, w.events.length);
    for (const ev of events) {
      if (ev.type === 'planted') {
        const crop = cropById(ev.cropId);
        this.ui.toast(`Planted ${crop.name}. Water it to grow.`, crop.color);
      } else if (ev.type === 'watered') {
        // The droplet burst is spawned by the click itself.
      } else if (ev.type === 'harvested') {
        const crop = cropById(ev.cropId);
        const rect = this.podRect(ev.podIndex);
        this.harvestBurst(rect.centerX, rect.centerY, crop.color);
        this.ui.toast(`Harvest Complete! +${ev.coins} coins`, crop.color);
      } else if (ev.type === 'ready') {
        const crop = cropById(ev.cropId);
        this.ui.toast(`${crop.name} is ready to harvest!`, crop.color);
      } else if (ev.type === 'newday') {
        const names = ev.delivered.map((id) => cropById(id).name).join(' + ');
        this.ui.toast(`Day ${ev.day} — ${ev.season}: seed delivery (${names})`, 0x7dff9a);
      } else if (ev.type === 'won') {
        this.showEndScreen(true);
      } else if (ev.type === 'lost') {
        this.showEndScreen(false);
      }
    }
    if (events.length > 0) this.ui.refresh();
    if (w.over) this.showEndScreen(w.won);
  }

  // ---- end screen ----

  buildEndScreen() {
    const s = this;
    this.endScreen = s.add.container(0, 0).setDepth(60).setVisible(false);
    const shade = s.add.rectangle(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT, 0x05080f, 0.72).setOrigin(0);
    const panel = s.add.graphics();
    panel.fillStyle(0x141c2e, 1);
    panel.fillRoundedRect(390, 210, 500, 300, 16);
    panel.lineStyle(3, 0x2ee6ff, 1);
    panel.strokeRoundedRect(390, 210, 500, 300, 16);
    this.endTitle = s.add.text(640, 260, '', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '38px', fontStyle: 'bold', color: '#eaf2ff',
    }).setOrigin(0.5);
    this.endBody = s.add.text(640, 330, '', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '20px', color: '#93a5c4', align: 'center',
    }).setOrigin(0.5);
    const again = s.add.text(640, 430, 'PLAY AGAIN  (R)', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#0d1b2a',
      backgroundColor: '#7dff9a', padding: { x: 22, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    again.on('pointerdown', () => this.restart());
    this.endScreen.add([shade, panel, this.endTitle, this.endBody, again]);
  }

  showEndScreen(won) {
    if (this.endScreen.visible) return;
    const w = this.world;
    this.endTitle.setText(won ? 'GOAL MET!' : 'SEASON OVER');
    this.endTitle.setColor(won ? '#7dff9a' : '#ffb020');
    this.endBody.setText(won
      ? `You earned ${w.coins} coins — a luminous harvest.\nThe greenhouse glows because of you.`
      : `You earned ${w.coins} of ${CONFIG.COIN_GOAL} coins.\nPlant the season's favourite and keep the pods watered.`);
    this.endScreen.setVisible(true);
    this.ui.refresh();
  }

  // ---- the loop ----

  update(time, delta) {
    // A wall-clock step: Phaser's delta is smoothed toward the target frame
    // rate, so on a slow machine the game clock would fall far behind real
    // time. The `time` argument is real milliseconds, so step from it
    // instead, capped at one second so a hidden tab does not fast-forward.
    if (this.lastTime === undefined) this.lastTime = time;
    const dt = Math.min(Math.max((time - this.lastTime) / 1000, 0), 1);
    this.lastTime = time;
    if (!this.shotMode && !this.world.over) {
      this.world.update(dt);
      this.drainEvents();
    } else if (this.shotMode) {
      // Staged shots hold still: the clock does not run, so the state the
      // screenshot shows is exactly the state the shot staged.
      this.drainEvents();
    }
    this.drawPods(time);
    this.ui.tick(time);
  }
}

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: CONFIG.WIDTH,
  height: CONFIG.HEIGHT,
  backgroundColor: '#0d1526',
  scene: GameScene,
  physics: { default: 'arcade' },
  fps: { target: 60 },
};

const game = new Phaser.Game(config);
window.__luminaGame = game;
