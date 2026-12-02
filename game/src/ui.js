// Lumina Greenhouse — the fixed chrome around the garden.
// The top bar carries the season calendar, the left panel carries the seed
// and harvest inventories and the tool buttons, and a toast line announces
// what just happened. Everything here is created once and refreshed when the
// world changes, so the text stays large and readable at a glance.
import { CONFIG, cropById } from './config.js';
import { drawCan, drawCrop, drawSeasonIcon, glowHalo } from './art.js';

const FONT = 'Trebuchet MS, Verdana, sans-serif';
const PANEL_BG = 0x141c2e;
const BAR_BG = 0x10182a;
const TEXT = '#eaf2ff';
const MUTED = '#93a5c4';

export class UI {
  constructor(scene, world, handlers) {
    this.scene = scene;
    this.world = world;
    this.handlers = handlers;
    this.selected = 'seed:fern'; // 'seed:<id>' or 'can'
    this.canCursor = null;
    this.toastText = null;
    this.toastBg = null;
    this.toastTimer = null;
    this.packetZones = [];
    this.buildTopBar();
    this.buildPanel();
    this.buildToast();
    this.refresh();
  }

  // ---- top bar: day, season calendar, coins ----

  buildTopBar() {
    const s = this.scene;
    const W = CONFIG.WIDTH;
    const H = CONFIG.TOP_BAR_H;
    const g = s.add.graphics().setDepth(10);
    g.fillStyle(BAR_BG, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x2ee6ff, 0.35);
    g.fillRect(0, H - 2, W, 2);

    this.dayText = s.add.text(16, 8, 'DAY 1', {
      fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: TEXT,
    }).setDepth(11);
    this.daySub = s.add.text(16, 42, 'of 20 days', {
      fontFamily: FONT, fontSize: '13px', color: MUTED,
    }).setDepth(11);

    // The season track: one line, four nodes, one glowing marker that walks
    // it as the days pass. A node's x is the day its season starts, so the
    // marker and the nodes share one scale: Spring day 1, Summer day 6,
    // Autumn day 11, Winter day 16, and the track ends at day 20.
    this.trackX0 = 300;
    this.trackX1 = 1060;
    this.trackY = 34;
    this.nodeX = CONFIG.SEASONS.map((_, i) => this.trackX0 + ((i * CONFIG.DAYS_PER_SEASON) / CONFIG.TOTAL_DAYS) * (this.trackX1 - this.trackX0));
    this.trackG = s.add.graphics().setDepth(11);
    this.markerG = s.add.graphics().setDepth(12);
    this.seasonLabels = CONFIG.SEASONS.map((season, i) => s.add.text(this.nodeX[i], 46, season.name, {
      fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: season.glow,
    }).setOrigin(0.5, 0).setDepth(11));

    this.coinsText = s.add.text(W - 16, 6, 'COINS 0', {
      fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#ffd23d',
    }).setOrigin(1, 0).setDepth(11);
    this.goalText = s.add.text(W - 16, 38, `goal ${CONFIG.COIN_GOAL}`, {
      fontFamily: FONT, fontSize: '14px', color: MUTED,
    }).setOrigin(1, 0).setDepth(11);
    // A thin goal bar under the coin count.
    this.goalBarBg = s.add.graphics().setDepth(11);
    this.goalBar = s.add.graphics().setDepth(12);
  }

  // ---- left panel: seeds, harvest, tools ----

  buildPanel() {
    const s = this.scene;
    const g = s.add.graphics().setDepth(10);
    g.fillStyle(PANEL_BG, 1);
    g.fillRect(0, CONFIG.TOP_BAR_H, CONFIG.PANEL_W, CONFIG.HEIGHT - CONFIG.TOP_BAR_H);
    g.fillStyle(0x2ee6ff, 0.25);
    g.fillRect(CONFIG.PANEL_W - 2, CONFIG.TOP_BAR_H, 2, CONFIG.HEIGHT - CONFIG.TOP_BAR_H);

    s.add.text(16, 78, 'SEEDS', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: TEXT,
    }).setDepth(11);

    // One packet per crop: icon, name, count, blurb, and a favoured badge
    // when its season is on. Packets are the seed selector (click or 1/2/3).
    this.packets = CONFIG.CROPS.map((crop, i) => {
      const y = 104 + i * 100;
      const rect = new Phaser.Geom.Rectangle(16, y, 200, 88);
      const zone = s.add.zone(116, y + 44, 200, 88).setInteractive({ useHandCursor: true }).setDepth(11);
      zone.on('pointerdown', () => this.handlers.onSelectSeed(crop.id));
      const bg = s.add.graphics().setDepth(11);
      const icon = s.add.graphics().setDepth(12);
      const name = s.add.text(64, y + 8, crop.name, {
        fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: TEXT,
      }).setDepth(12);
      const count = s.add.text(208, y + 8, 'x0', {
        fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: crop.glow,
      }).setOrigin(1, 0).setDepth(12);
      const blurb = s.add.text(64, y + 32, crop.blurb, {
        fontFamily: FONT, fontSize: '12px', color: MUTED, wordWrap: { width: 140 },
      }).setDepth(12);
      const badge = s.add.text(64, y + 62, '', {
        fontFamily: FONT, fontSize: '12px', fontStyle: 'bold', color: crop.glow,
      }).setDepth(12);
      return { crop, rect, bg, icon, name, count, blurb, badge };
    });

    const hy = 424;
    s.add.text(16, hy, 'HARVEST', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: TEXT,
    }).setDepth(11);
    this.harvestRows = CONFIG.CROPS.map((crop, i) => {
      const y = hy + 28 + i * 38;
      const icon = s.add.graphics().setDepth(12);
      const name = s.add.text(56, y, crop.name, {
        fontFamily: FONT, fontSize: '16px', color: TEXT,
      }).setDepth(12);
      const count = s.add.text(208, y, 'x0', {
        fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: crop.glow,
      }).setOrigin(1, 0).setDepth(12);
      return { crop, icon, name, count, y };
    });

    // The watering can button (C) and the Next Day button (N).
    const by = 566;
    this.canZone = s.add.zone(116, by + 28, 200, 56).setInteractive({ useHandCursor: true }).setDepth(11);
    this.canZone.on('pointerdown', () => this.handlers.onSelectCan());
    this.canBg = s.add.graphics().setDepth(11);
    this.canIcon = s.add.graphics().setDepth(12);
    s.add.text(76, by + 10, 'WATERING CAN', {
      fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: TEXT,
    }).setDepth(12);
    s.add.text(76, by + 32, 'press C or click', {
      fontFamily: FONT, fontSize: '12px', color: MUTED,
    }).setDepth(12);

    const ny = 636;
    this.dayZone = s.add.zone(116, ny + 24, 200, 48).setInteractive({ useHandCursor: true }).setDepth(11);
    this.dayZone.on('pointerdown', () => this.handlers.onNextDay());
    this.dayBg = s.add.graphics().setDepth(11);
    s.add.text(116, ny + 24, 'NEXT DAY  (N)', {
      fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#0d1b2a',
    }).setOrigin(0.5).setDepth(12);

    // The hint line across the bottom of the garden, in the garden area.
    this.hintText = s.add.text(756, 696, '', {
      fontFamily: FONT, fontSize: '16px', color: MUTED,
    }).setOrigin(0.5).setDepth(11);

    // The watering-can cursor that follows the pointer while the can is held.
    this.canCursor = s.add.container(0, 0).setDepth(50).setVisible(false);
    const canG = s.add.graphics();
    drawCan(canG, 0, 0, 44);
    this.canCursor.add(canG);
  }

  // ---- toast ----

  buildToast() {
    const s = this.scene;
    this.toastBg = s.add.graphics().setDepth(40).setVisible(false);
    this.toastText = s.add.text(CONFIG.WIDTH / 2 + 116, 96, '', {
      fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#0d1b2a',
    }).setOrigin(0.5).setDepth(41).setVisible(false);
  }

  toast(message, color = 0x7dff9a, sticky = false) {
    const s = this.scene;
    const w = Math.max(280, message.length * 12 + 48);
    const x = CONFIG.WIDTH / 2 + 116 - w / 2;
    this.toastBg.clear();
    this.toastBg.fillStyle(0x0d1b2a, 0.85);
    this.toastBg.fillRoundedRect(x - 4, 78, w + 8, 40, 10);
    this.toastBg.fillStyle(color, 1);
    this.toastBg.fillRoundedRect(x - 4, 78, w + 8, 40, 10);
    this.toastBg.fillStyle(0x0d1b2a, 0.0);
    this.toastText.setText(message);
    this.toastText.setColor('#0d1b2a');
    this.toastBg.setVisible(true);
    this.toastText.setVisible(true);
    this.toastBg.setAlpha(1);
    this.toastText.setAlpha(1);
    if (this.toastTimer) this.toastTimer.remove(false);
    // A sticky toast stays up until another toast replaces it; staged
    // screenshots use it so the message is still there when the shot is taken.
    if (sticky) {
      this.toastTimer = null;
      return;
    }
    this.toastTimer = s.time.delayedCall(2200, () => {
      s.tweens.add({
        targets: [this.toastBg, this.toastText],
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.toastBg.setVisible(false);
          this.toastText.setVisible(false);
        },
      });
    });
  }

  // ---- selection ----

  setSelected(selected) {
    this.selected = selected;
    const can = selected === 'can';
    this.canCursor.setVisible(can);
    this.scene.input.setDefaultCursor(can ? 'none' : 'default');
    this.refresh();
  }

  moveCanCursor(x, y) {
    if (this.canCursor) this.canCursor.setPosition(x - 10, y - 6);
  }

  // ---- per-frame ----

  tick(time) {
    // The glowing marker walks the season track as the day passes.
    const w = this.world;
    const daySpan = (w.day - 1 + w.dayProgress) / CONFIG.TOTAL_DAYS;
    const mx = this.trackX0 + daySpan * (this.trackX1 - this.trackX0);
    const pulse = 0.55 + 0.35 * Math.sin(time * 0.006);
    this.markerG.clear();
    glowHalo(this.markerG, mx, this.trackY, 16, 0xffffff, 0.25 * pulse + 0.1);
    this.markerG.fillStyle(0xffffff, 1);
    this.markerG.fillCircle(mx, this.trackY, 6);
    this.markerG.fillStyle(0x2ee6ff, 1);
    this.markerG.fillCircle(mx, this.trackY, 3.5);
  }

  // ---- refresh: redraw everything that depends on world state ----

  refresh() {
    const w = this.world;
    const s = this.scene;
    this.dayText.setText(`DAY ${Math.min(w.day, CONFIG.TOTAL_DAYS)}`);
    this.daySub.setText(`of ${CONFIG.TOTAL_DAYS} days  •  ${w.season.name}`);
    this.coinsText.setText(`COINS ${w.coins}`);
    this.goalText.setText(`goal ${CONFIG.COIN_GOAL}  •  ${w.won ? 'GOAL MET!' : `${Math.max(0, CONFIG.COIN_GOAL - w.coins)} to go`}`);
    this.goalBarBg.clear();
    this.goalBarBg.fillStyle(0x22304d, 1);
    this.goalBarBg.fillRoundedRect(CONFIG.WIDTH - 216, 56, 200, 6, 3);
    this.goalBar.clear();
    this.goalBar.fillStyle(0xffd23d, 1);
    this.goalBar.fillRoundedRect(CONFIG.WIDTH - 216, 56, 200 * Math.min(1, w.coins / CONFIG.COIN_GOAL), 6, 3);

    // The track: past seasons in their colours, the current one glowing.
    this.trackG.clear();
    this.trackG.lineStyle(4, 0x33415e, 1);
    this.trackG.lineBetween(this.trackX0, this.trackY, this.trackX1, this.trackY);
    CONFIG.SEASONS.forEach((season, i) => {
      const x = this.nodeX[i];
      const isCurrent = w.season.id === season.id;
      const isPast = CONFIG.SEASONS.indexOf(w.season) > i;
      if (isCurrent) glowHalo(this.trackG, x, this.trackY, 24, season.color, 0.4);
      this.trackG.fillStyle(isPast ? season.color : 0x33415e, 1);
      this.trackG.fillCircle(x, this.trackY, isCurrent ? 11 : 8);
      drawSeasonIcon(this.trackG, season.icon, x, this.trackY, 15, isCurrent || isPast ? 0x0d1b2a : 0x8fa3c4);
      this.seasonLabels[i].setColor(isCurrent ? season.glow : MUTED);
    });

    // Seed packets: counts, the favoured badge, and the selected outline.
    for (const p of this.packets) {
      const isSelected = this.selected === `seed:${p.crop.id}`;
      const favoured = p.crop.favouredSeason === w.season.id;
      p.bg.clear();
      p.bg.fillStyle(isSelected ? 0x1d2f4d : 0x1a2438, 1);
      p.bg.fillRoundedRect(p.rect.x, p.rect.y, p.rect.width, p.rect.height, 8);
      p.bg.lineStyle(isSelected ? 3 : 1.5, isSelected ? p.crop.color : 0x33415e, 1);
      p.bg.strokeRoundedRect(p.rect.x, p.rect.y, p.rect.width, p.rect.height, 8);
      p.icon.clear();
      drawCrop(p.icon, p.crop.id, p.rect.x + 34, p.rect.y + 74, 52, p.crop.stages - 1, 0);
      p.count.setText(`x${w.seeds[p.crop.id] ?? 0}`);
      p.badge.setText(favoured ? '★ FAVOURED' : '');
      p.badge.setColor(p.crop.glow);
    }

    // Harvest rows.
    for (const r of this.harvestRows) {
      r.icon.clear();
      drawCrop(r.icon, r.crop.id, 36, r.y + 28, 32, r.crop.stages - 1, 0);
      r.count.setText(`x${w.harvested[r.crop.id] ?? 0}`);
    }

    // Tool buttons.
    const canSelected = this.selected === 'can';
    this.canBg.clear();
    this.canBg.fillStyle(canSelected ? 0x1d2f4d : 0x1a2438, 1);
    this.canBg.fillRoundedRect(16, 566, 200, 56, 8);
    this.canBg.lineStyle(canSelected ? 3 : 1.5, canSelected ? 0x9fd8ff : 0x33415e, 1);
    this.canBg.strokeRoundedRect(16, 566, 200, 56, 8);
    this.canIcon.clear();
    drawCan(this.canIcon, 44, 594, 26);
    this.dayBg.clear();
    this.dayBg.fillStyle(0x7dff9a, 1);
    this.dayBg.fillRoundedRect(16, 636, 200, 48, 8);

    // The hint line: the next thing to do, in plain words.
    const anyReady = w.pods.some((p) => p.planting && p.planting.growth >= 1);
    const anyDry = w.pods.some((p) => p.planting && p.planting.growth < 1 && p.planting.water <= 0);
    const anyPlanted = w.pods.some((p) => p.planting);
    let hint = 'Select a seed on the left, then click an empty pod to plant it.';
    if (w.over) hint = w.won ? 'Goal met — a luminous harvest! Press R to play again.' : 'The season is over. Press R to try again.';
    else if (anyReady) hint = 'A crop is glowing — click it to harvest!';
    else if (anyDry) hint = 'A pod has run dry. Grab the watering can (C) and water it.';
    else if (anyPlanted) hint = 'Crops grow only while watered. Keep the can handy.';
    this.hintText.setText(hint);
    void s;
  }
}
