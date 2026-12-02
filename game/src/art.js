// Lumina Greenhouse — every picture in the game, drawn in code.
// No image files: the plants, the season icons and the watering can are all
// Phaser Graphics calls, so the game ships no art assets at all. Each crop
// has its own silhouette at every stage, so a stage is readable at a glance.
import { cropById } from './config.js';

// A soft halo behind a glowing thing. The halo is what makes the neon crops
// read against the dark greenhouse at a glance.
export function glowHalo(g, x, y, radius, color, alpha = 0.22) {
  g.fillStyle(color, alpha);
  g.fillCircle(x, y, radius);
  g.fillStyle(color, alpha * 0.6);
  g.fillCircle(x, y, radius * 0.6);
}

// Draw one crop at a stage, rooted at (cx, baseY) and growing upward to
// about `size` pixels tall. Stage 0 is always a seed; the last stage is the
// mature plant with its glow. `time` animates a gentle sway.
export function drawCrop(g, cropId, cx, baseY, size, stage, time = 0) {
  const crop = cropById(cropId);
  if (!crop) return;
  const sway = Math.sin(time * 1.6 + cx * 0.05) * size * 0.02;
  const color = crop.color;
  const dark = crop.dark;
  const last = crop.stages - 1;

  if (stage <= 0) {
    // A seed: a small bright dot with a faint halo, nestled in the pod.
    glowHalo(g, cx, baseY - size * 0.08, size * 0.22, color, 0.3);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(cx, baseY - size * 0.08, size * 0.07);
    g.fillStyle(color, 1);
    g.fillCircle(cx, baseY - size * 0.08, size * 0.045);
    return;
  }

  if (cropId === 'fern') {
    // Glow-Fern: feathery fronds that arc out from a short stem. More fronds
    // and more height at each stage; the mature fern glows.
    const fronds = stage + 1; // 2, then 3
    const height = size * (0.45 + 0.28 * stage);
    if (stage >= last) glowHalo(g, cx, baseY - height * 0.5, size * 0.55, color, 0.3);
    g.lineStyle(size * 0.045, dark, 1);
    g.lineBetween(cx, baseY, cx + sway * 0.4, baseY - height * 0.55);
    for (let i = 0; i < fronds; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (Math.floor(i / 2) + 1) * size * 0.16;
      const top = baseY - height * (0.35 + 0.22 * (i % 2));
      // Phaser's Graphics has no curve call, so the frond's arc is a
      // quadratic Bezier sampled into short straight segments.
      const x0 = cx;
      const y0 = baseY - height * 0.3;
      const cpx = cx + side * spread;
      const cpy = top + height * 0.18;
      const x1 = cx + side * spread * 1.35 + sway;
      const y1 = top;
      g.lineStyle(size * 0.05, color, 1);
      g.beginPath();
      g.moveTo(x0, y0);
      for (let step = 1; step <= 8; step += 1) {
        const t = step / 8;
        const u = 1 - t;
        g.lineTo(
          u * u * x0 + 2 * u * t * cpx + t * t * x1,
          u * u * y0 + 2 * u * t * cpy + t * t * y1,
        );
      }
      g.strokePath();
      // Leaflets along the frond.
      for (let j = 1; j <= 3; j += 1) {
        const t = j / 4;
        const lx = cx + side * spread * 1.35 * t + sway * t;
        const ly = baseY - height * 0.3 + (top - (baseY - height * 0.3)) * t;
        g.fillStyle(color, 0.9);
        g.fillEllipse(lx, ly, size * 0.09, size * 0.05);
      }
    }
    return;
  }

  if (cropId === 'bulb') {
    // Sun-Bulb: a stem with leaves, crowned by a round bulb that gains rays
    // as it matures and blazes at the last stage.
    const height = size * (0.4 + 0.2 * stage);
    if (stage >= last) glowHalo(g, cx, baseY - height, size * 0.5, color, 0.32);
    g.lineStyle(size * 0.05, dark, 1);
    g.lineBetween(cx, baseY, cx + sway * 0.5, baseY - height * 0.85);
    g.fillStyle(color, 0.9);
    g.fillEllipse(cx - size * 0.14, baseY - height * 0.3, size * 0.2, size * 0.09);
    g.fillEllipse(cx + size * 0.14, baseY - height * 0.42, size * 0.2, size * 0.09);
    if (stage >= 2) {
      // The bulb itself, with rays from stage 3 on.
      if (stage >= 3) {
        g.lineStyle(size * 0.04, color, 1);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2 + time * 0.3;
          const r1 = size * 0.2;
          const r2 = size * 0.3;
          g.lineBetween(
            cx + Math.cos(a) * r1, baseY - height + Math.sin(a) * r1,
            cx + Math.cos(a) * r2, baseY - height + Math.sin(a) * r2,
          );
        }
      }
      g.fillStyle(color, 1);
      g.fillCircle(cx + sway * 0.5, baseY - height, size * 0.16);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(cx + sway * 0.5 - size * 0.05, baseY - height - size * 0.05, size * 0.06);
    } else {
      // Stage 1: just a sprout tip.
      g.fillStyle(color, 1);
      g.fillCircle(cx + sway * 0.5, baseY - height * 0.85, size * 0.07);
    }
    return;
  }

  // Void-Orchid: a tall dark stem with leaves, then magenta blooms that
  // open one by one; the mature orchid carries three glowing flowers.
  const height = size * (0.4 + 0.14 * stage);
  if (stage >= last) glowHalo(g, cx, baseY - height * 0.7, size * 0.55, color, 0.3);
  g.lineStyle(size * 0.045, dark, 1);
  g.lineBetween(cx, baseY, cx + sway * 0.5, baseY - height);
  if (stage >= 2) {
    g.fillStyle(color, 0.85);
    g.fillEllipse(cx - size * 0.15, baseY - height * 0.35, size * 0.22, size * 0.1);
    g.fillEllipse(cx + size * 0.15, baseY - height * 0.5, size * 0.22, size * 0.1);
  }
  const blooms = Math.max(0, stage - 1); // 1 bloom at stage 2, up to 3
  for (let i = 0; i < blooms; i += 1) {
    const bx = cx + sway * 0.5 + (i - (blooms - 1) / 2) * size * 0.3;
    const by = baseY - height * (0.72 + 0.14 * (i % 2));
    const pr = size * (0.11 + 0.02 * (stage - 2));
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      g.fillStyle(color, 0.95);
      g.fillCircle(bx + Math.cos(a) * pr * 0.8, by + Math.sin(a) * pr * 0.8, pr * 0.55);
    }
    g.fillStyle(0xffffff, 1);
    g.fillCircle(bx, by, pr * 0.32);
  }
  if (stage === 1) {
    g.fillStyle(color, 1);
    g.fillCircle(cx + sway * 0.5, baseY - height, size * 0.06);
  }
}

// A season icon, drawn in `color` at (x, y) inside a `size` box.
export function drawSeasonIcon(g, icon, x, y, size, color) {
  const s = size;
  if (icon === 'sprout') {
    g.lineStyle(s * 0.09, color, 1);
    g.lineBetween(x, y + s * 0.32, x, y - s * 0.1);
    g.fillStyle(color, 1);
    g.fillEllipse(x - s * 0.2, y - s * 0.05, s * 0.36, s * 0.2);
    g.fillEllipse(x + s * 0.2, y - s * 0.18, s * 0.36, s * 0.2);
  } else if (icon === 'sun') {
    g.fillStyle(color, 1);
    g.fillCircle(x, y, s * 0.22);
    g.lineStyle(s * 0.08, color, 1);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      g.lineBetween(
        x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3,
        x + Math.cos(a) * s * 0.44, y + Math.sin(a) * s * 0.44,
      );
    }
  } else if (icon === 'leaf') {
    g.fillStyle(color, 1);
    g.fillEllipse(x, y, s * 0.42, s * 0.62);
    g.lineStyle(s * 0.07, 0x0d1b2a, 1);
    g.lineBetween(x, y - s * 0.28, x + s * 0.08, y + s * 0.3);
  } else {
    // snow: a six-armed flake
    g.lineStyle(s * 0.09, color, 1);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      g.lineBetween(
        x - Math.cos(a) * s * 0.36, y - Math.sin(a) * s * 0.36,
        x + Math.cos(a) * s * 0.36, y + Math.sin(a) * s * 0.36,
      );
    }
  }
}

// A watering can, drawn at (x, y) with its spout pointing right-down. Used
// for the panel button and for the cursor that follows the pointer.
export function drawCan(g, x, y, scale, color = 0x9fd8ff) {
  const s = scale;
  g.fillStyle(color, 1);
  g.fillRoundedRect(x - s * 0.5, y - s * 0.32, s, s * 0.62, s * 0.1);
  g.fillStyle(color, 0.85);
  g.fillEllipse(x + s * 0.1, y - s * 0.32, s * 0.34, s * 0.12);
  // Spout, angled down to the right, with a rose head.
  g.lineStyle(s * 0.14, color, 1);
  g.lineBetween(x + s * 0.42, y - s * 0.1, x + s * 0.78, y + s * 0.28);
  g.fillStyle(color, 1);
  g.fillCircle(x + s * 0.82, y + s * 0.32, s * 0.14);
  // Handle on the left.
  g.lineStyle(s * 0.1, color, 1);
  g.beginPath();
  g.arc(x - s * 0.52, y, s * 0.26, Math.PI * 0.5, Math.PI * 1.5, false);
  g.strokePath();
}
