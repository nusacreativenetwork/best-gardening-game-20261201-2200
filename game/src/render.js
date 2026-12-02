// Every pixel of Season Garden: the beds and their crops at each growth
// stage, the seed shop, the harvest basket, the season calendar, the
// watering can in hand, and the title / pause / help / year-over screens.
// The canvas is a fixed 1280x720 logical area scaled to the window.

import { BEDS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, GOAL_COINS, PALETTE, VIEW } from './config.js';
import { seasonOf, seasonRate } from './seasons.js';
import { gardenCounts, plotReady, plotStage } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const LEFT = { x: 8, w: 200 };
const RIGHT = { x: 1056, w: 216 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** One small leaf, drawn as two arcs. */
function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw one crop at a growth stage, rooted at (cx, baseY). Stage 0 is seed
 * dots in the soil, 1 a sprout, 2 a young plant, 3 a mature plant, 4 a
 * glowing plant heavy with fruit. `time` sways the leaves.
 */
export function drawPlant(ctx, crop, stage, cx, baseY, scale, time) {
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2 * scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#5d4030';
    for (const [dx, dy] of [[-14, -4], [0, -8], [14, -3]]) {
      ctx.beginPath();
      ctx.arc(dx * scale, dy * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const h = crop.height * scale * (stage === 1 ? 0.35 : stage === 2 ? 0.6 : stage === 3 ? 0.85 : 1);
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, -h * 0.6, sway, -h);
  ctx.stroke();
  // Leaves, more of them as the plant grows.
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leaves; i += 1) {
    const a = -0.9 + (i / Math.max(1, leaves - 1)) * 1.8;
    const ly = -h * (0.35 + 0.55 * (i % 3) / 2);
    leaf(ctx, sway * 0.6, ly, (10 + stage * 4) * scale, a, crop.leaf);
  }
  if (stage >= 3) drawFruit(ctx, crop, sway, -h, scale, stage);
  ctx.restore();
}

/** The fruit or root each crop is recognised by, at the plant's top. */
function drawFruit(ctx, crop, sway, topY, scale, stage) {
  const big = stage === 4;
  const s = scale * (big ? 1.15 : 0.8);
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'carrot') {
    // Orange root peeking out of the soil, green tops above.
    ctx.beginPath();
    ctx.moveTo(-7 * s, 2);
    ctx.lineTo(7 * s, 2);
    ctx.lineTo(0, 14 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-10, -6], [8, -10], [0, -2], [-2, -14]]) {
      ctx.beginPath();
      ctx.arc(dx * s + sway, topY + dy * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-12, -8], [10, -12], [0, -20], [12, -2]]) {
      ctx.beginPath();
      ctx.arc(dx * s + sway, topY + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'corn') {
    ctx.fillStyle = crop.fruit;
    roundRect(ctx, sway - 6 * s, topY - 26 * s, 12 * s, 24 * s, 6 * s);
    ctx.fill();
    ctx.strokeStyle = '#d9a514';
    ctx.lineWidth = 1.5 * s;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sway - 6 * s, topY - (20 - i * 7) * s);
      ctx.lineTo(sway + 6 * s, topY - (20 - i * 7) * s);
      ctx.stroke();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.arc(sway, topY - 8 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(sway, topY - 8 * s, 7 * s, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'cabbage') {
    ctx.beginPath();
    ctx.arc(sway, topY - 6 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8fbf6f';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(sway, topY - 6 * s, 7 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (big) {
    // Ready crops sparkle.
    ctx.fillStyle = '#fff3b0';
    for (const [dx, dy] of [[-18, -26], [16, -30], [20, -8]]) {
      ctx.beginPath();
      ctx.arc(sway + dx * s, topY + dy * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The watering can, drawn at (x, y); tilt and droplets when pouring. */
function drawCan(ctx, x, y, scale, pouring, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.35 : -0.12);
  ctx.fillStyle = '#5b8c5a';
  ctx.strokeStyle = '#3d6b3c';
  ctx.lineWidth = 2;
  // Body.
  roundRect(ctx, -22 * scale, -16 * scale, 40 * scale, 30 * scale, 8 * scale);
  ctx.fill();
  ctx.stroke();
  // Spout.
  ctx.beginPath();
  ctx.moveTo(-20 * scale, -8 * scale);
  ctx.lineTo(-44 * scale, 2 * scale);
  ctx.lineTo(-40 * scale, 10 * scale);
  ctx.lineTo(-18 * scale, 2 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Handle.
  ctx.beginPath();
  ctx.arc(20 * scale, -2 * scale, 10 * scale, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#4aa3df';
    for (let i = 0; i < 5; i += 1) {
      const dy = ((time * 160 + i * 22) % 64);
      const dx = -44 * scale + Math.sin(time * 6 + i) * 4 + dy * 0.25;
      ctx.beginPath();
      ctx.arc(x + dx, y + 12 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawBed(garden, index, time) {
    const col = index % BEDS.cols;
    const row = Math.floor(index / BEDS.cols);
    const x = BEDS.x + col * (BEDS.plot + BEDS.gap);
    const y = BEDS.y + row * (BEDS.plot + BEDS.gap);
    const plot = garden.plots[index];
    const ready = plotReady(plot);
    // Soil: dark and damp when watered, pale and cracked when dry.
    ctx.fillStyle = plot.water > 0 ? PALETTE.soilWet : PALETTE.soilDry;
    ctx.strokeStyle = ready ? PALETTE.readyGlow : PALETTE.soilEdge;
    ctx.lineWidth = ready ? 4 : 2;
    roundRect(ctx, x, y, BEDS.plot, BEDS.plot, 14);
    ctx.fill();
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 12, y + (i * BEDS.plot) / 4);
      ctx.lineTo(x + BEDS.plot - 12, y + (i * BEDS.plot) / 4);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = CROP_BY_ID[plot.crop];
      const stage = plotStage(plot);
      if (plot.wilted) ctx.globalAlpha = 0.55;
      drawPlant(ctx, crop, stage, x + BEDS.plot / 2, y + BEDS.plot - 22, 1.05, time);
      ctx.globalAlpha = 1;
      if (ready) {
        ctx.fillStyle = PALETTE.readyGlow;
        ctx.strokeStyle = '#b98a1d';
        ctx.lineWidth = 1.5;
        roundRect(ctx, x + BEDS.plot / 2 - 36, y + 8, 72, 22, 11);
        ctx.fill();
        ctx.stroke();
        text(ctx, 'READY!', x + BEDS.plot / 2, y + 24, 13, PALETTE.ink, 800, 'center');
      } else if (plot.wilted) {
        ctx.fillStyle = '#fbe9e7';
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 1.5;
        roundRect(ctx, x + BEDS.plot / 2 - 40, y + 8, 80, 22, 11);
        ctx.fill();
        ctx.stroke();
        text(ctx, 'THIRSTY!', x + BEDS.plot / 2, y + 24, 12, PALETTE.danger, 800, 'center');
      }
      // Growth bar under the plant.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(ctx, x + 18, y + BEDS.plot - 12, BEDS.plot - 36, 6, 3);
      ctx.fill();
      ctx.fillStyle = stage === 4 ? PALETTE.readyGlow : '#a7c957';
      roundRect(ctx, x + 18, y + BEDS.plot - 12, (BEDS.plot - 36) * plot.progress, 6, 3);
      ctx.fill();
    }
    // Water drops show how wet the soil is.
    for (let i = 0; i < plot.water; i += 1) {
      ctx.fillStyle = PALETTE.water;
      ctx.beginPath();
      ctx.arc(x + BEDS.plot - 16 - i * 14, y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCalendar(garden) {
    const { season, dayInSeason } = seasonOf(garden.day);
    const cx = 470;
    text(ctx, `${season.name}  •  Day ${garden.day} of 32`, cx, 30, 15, PALETTE.ink, 700, 'center');
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const x = cx - (DAYS_PER_SEASON * 32) / 2 + (d - 1) * 32;
      const today = d === dayInSeason;
      ctx.fillStyle = today ? season.color : d < dayInSeason ? '#e6d9bd' : PALETTE.panel;
      ctx.strokeStyle = today ? '#fff' : PALETTE.panelEdge;
      ctx.lineWidth = today ? 3 : 1.5;
      roundRect(ctx, x, 38, 28, 26, 7);
      ctx.fill();
      ctx.stroke();
      text(ctx, String(d), x + 14, 57, 13, today ? '#fff' : PALETTE.ink, today ? 800 : 600, 'center');
    }
    text(ctx, 'Season calendar', cx, 76, 10, PALETTE.muted, 600, 'center');
  }

  function drawSeedShop(garden) {
    const { season } = seasonOf(garden.day);
    panel(ctx, LEFT.x, 84, LEFT.w, 628);
    text(ctx, 'SEEDS  (keys 1–6)', LEFT.x + 14, 110, 13, PALETTE.ink, 800);
    text(ctx, 'Click a bed to plant', LEFT.x + 14, 128, 11, PALETTE.muted, 600);
    CROPS.forEach((crop, i) => {
      const y = 150 + i * 62;
      const selected = garden.selectedSeed === crop.id;
      const owned = garden.seeds[crop.id];
      ctx.fillStyle = selected ? '#fdeecb' : owned > 0 ? '#fff' : '#f3ead3';
      ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, 12, y, 188, 56, 10);
      ctx.fill();
      ctx.stroke();
      drawPlant(ctx, crop, 2, 36, y + 46, 0.62, 0);
      text(ctx, crop.name, 58, y + 22, 14, PALETTE.ink, 700);
      const rate = seasonRate(crop.id, season);
      text(ctx, rate > 1 ? '★ loves this season' : rate < 1 ? '✕ slow this season' : '· grows fine', 58, y + 40, 10, rate > 1 ? '#2f7d32' : rate < 1 ? '#b3541e' : PALETTE.muted, 600);
      text(ctx, `×${owned}`, 150, y + 22, 14, owned > 0 ? PALETTE.ink : PALETTE.danger, 800);
      text(ctx, `+${crop.seedPrice}c`, 150, y + 40, 11, PALETTE.muted, 600);
      if (selected) text(ctx, '✓', 182, y + 24, 16, PALETTE.accent, 800);
    });
    // Harvest basket.
    text(ctx, 'HARVEST BASKET', LEFT.x + 14, 548, 13, PALETTE.ink, 800);
    CROPS.forEach((crop, i) => {
      const bx = 12 + (i % 3) * 64;
      const by = 560 + Math.floor(i / 3) * 42;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      roundRect(ctx, bx, by, 60, 36, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(bx + 13, by + 18, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `×${garden.basket[crop.id]}`, bx + 26, by + 23, 13, PALETTE.ink, 700);
    });
    text(ctx, `Picked ${garden.harvested}  •  Earned ${garden.earned}c`, LEFT.x + 14, 668, 12, PALETTE.muted, 600);
    text(ctx, `Goal: ${GOAL_COINS}c in 32 days`, LEFT.x + 14, 688, 12, garden.earned >= GOAL_COINS ? '#2f7d32' : PALETTE.muted, 700);
  }

  function drawRightPanel(garden, time) {
    const { season } = seasonOf(garden.day);
    const counts = gardenCounts(garden);
    panel(ctx, RIGHT.x, 84, RIGHT.w, 628);
    // Weather.
    text(ctx, 'TODAY', RIGHT.x + 14, 110, 13, PALETTE.ink, 800);
    text(ctx, `${garden.weather.icon}  ${garden.weather.name}`, RIGHT.x + 14, 136, 16, PALETTE.ink, 700);
    text(ctx, garden.weather.rain ? 'Rain waters every bed!' : 'Dry day — water your crops.', RIGHT.x + 14, 156, 11, PALETTE.muted, 600);
    // Watering can.
    text(ctx, 'WATERING CAN', RIGHT.x + 14, 196, 13, PALETTE.ink, 800);
    drawCan(ctx, RIGHT.x + 62, 240, 1.5, false, time);
    text(ctx, `Water ${garden.canWater}/${12}`, RIGHT.x + 130, 232, 14, PALETTE.ink, 700);
    ctx.fillStyle = '#e6d9bd';
    roundRect(ctx, RIGHT.x + 130, 242, 72, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.water;
    roundRect(ctx, RIGHT.x + 130, 242, 72 * (garden.canWater / 12), 10, 5);
    ctx.fill();
    text(ctx, 'Drag across beds to water', RIGHT.x + 14, 272, 11, PALETTE.muted, 600);
    ctx.fillStyle = garden.canWater > 0 ? '#eaf3fb' : '#fbe9e7';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 1092, 300, 176, 40, 9);
    ctx.fill();
    ctx.stroke();
    text(ctx, '⛲  Refill at well  (R)', 1180, 325, 13, PALETTE.ink, 700, 'center');
    // Season bonus.
    text(ctx, 'SEASON BONUS', RIGHT.x + 14, 380, 13, PALETTE.ink, 800);
    text(ctx, `${season.name} favours:`, RIGHT.x + 14, 400, 12, '#2f7d32', 700);
    text(ctx, season.bonus.map((id) => CROP_BY_ID[id].name).join(' & '), RIGHT.x + 14, 418, 12, '#2f7d32', 700);
    const weak = season.weak.map((id) => CROP_BY_ID[id].name).join(', ');
    text(ctx, `Slow now: ${weak}`, RIGHT.x + 14, 438, 12, '#b3541e', 600);
    text(ctx, 'Plant now or wait for', RIGHT.x + 14, 458, 11, PALETTE.muted, 600);
    text(ctx, 'the season that rewards it.', RIGHT.x + 14, 474, 11, PALETTE.muted, 600);
    // Garden counts.
    text(ctx, 'GARDEN', RIGHT.x + 14, 500, 13, PALETTE.ink, 800);
    text(ctx, `Planted ${counts.planted}  •  Ready ${counts.ready}`, RIGHT.x + 14, 524, 12, PALETTE.ink, 600);
    text(ctx, counts.wilted > 0 ? `${counts.wilted} thirsty — water them!` : 'All crops watered & happy', RIGHT.x + 14, 544, 12, counts.wilted > 0 ? PALETTE.danger : '#2f7d32', 600);
    // End day.
    ctx.fillStyle = '#f2c230';
    ctx.strokeStyle = '#b98a1d';
    ctx.lineWidth = 2;
    roundRect(ctx, 1092, 596, 176, 46, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, '⏾  End Day  (N)', 1180, 625, 15, PALETTE.ink, 800, 'center');
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 1092, 648, 176, 34, 9);
    ctx.fill();
    ctx.stroke();
    text(ctx, 'How to play  (H)', 1180, 670, 13, PALETTE.ink, 700, 'center');
  }

  function drawTopBar(garden) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, VIEW.width, 76);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 76);
    ctx.lineTo(VIEW.width, 76);
    ctx.stroke();
    text(ctx, '🌱 Season Garden', 16, 42, 26, PALETTE.ink, 800);
    text(ctx, 'a year in the garden', 16, 64, 11, PALETTE.muted, 600);
    drawCalendar(garden);
    text(ctx, `🪙 ${garden.coins}`, 1240, 42, 24, PALETTE.ink, 800, 'right');
    text(ctx, `earned ${garden.earned}c`, 1240, 64, 11, PALETTE.muted, 600, 'right');
  }

  function drawLog(garden) {
    const lines = garden.log.slice(-2);
    lines.forEach((line, i) => {
      text(ctx, line, 216, 676 + i * 20, 13, i === lines.length - 1 ? PALETTE.ink : PALETTE.muted, 600);
    });
    text(ctx, 'Click empty bed: plant  •  Click crop: water  •  Click glowing crop: harvest  •  1–6: pick seed', 216, 710, 11, PALETTE.muted, 600);
  }

  function drawOverlay(title, lines, buttonLabel) {
    ctx.fillStyle = 'rgba(30, 22, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, 340, 150, 600, 400);
    text(ctx, title, 640, 220, 34, PALETTE.ink, 800, 'center');
    lines.forEach((line, i) => {
      text(ctx, line, 640, 268 + i * 30, 16, PALETTE.ink, 600, 'center');
    });
    if (buttonLabel) {
      ctx.fillStyle = '#f2c230';
      ctx.strokeStyle = '#b98a1d';
      ctx.lineWidth = 2;
      roundRect(ctx, 540, 470, 200, 48, 10);
      ctx.fill();
      ctx.stroke();
      text(ctx, buttonLabel, 640, 501, 16, PALETTE.ink, 800, 'center');
    }
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(30, 22, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, 340, 120, 600, 480);
    text(ctx, 'How to play', 640, 170, 28, PALETTE.ink, 800, 'center');
    const lines = [
      'Pick a seed (click it, or keys 1–6), then click an empty bed to plant.',
      'Click its price — or press B — to buy one more seed of that crop.',
      'Click a growing crop — or drag across beds — to water it from your can.',
      'Crops grow overnight. Wet soil grows fast; dry soil grows slow and wilts.',
      'Each season favours some crops and slows others — check the calendar.',
      'Click a glowing READY crop to harvest it for coins, then buy more seeds.',
      'Rain waters every bed for free. Refill the can at the well (R).',
      'End the day with the button or N. The year lasts 32 days: earn 200 coins!',
      '',
      'Press H or click to close this help.',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, 640, 214 + i * 28, 14, PALETTE.ink, 600, 'center');
    });
  }

  function draw(garden, screen, view, time) {
    const { season } = seasonOf(garden.day);
    // Page and garden backdrop, tinted by the season.
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = season.sky;
    roundRect(ctx, 208, 84, 844, 564, 16);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedGrass;
    roundRect(ctx, 208, 84, 844, 18, 9);
    ctx.fill();
    // Decorative flowers along the garden edge.
    for (let i = 0; i < 8; i += 1) {
      const fx = 240 + i * 104;
      ctx.fillStyle = ['#e86a92', '#f2c230', '#fff', '#c084fc'][i % 4];
      ctx.beginPath();
      ctx.arc(fx, 648, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e9b47';
      ctx.fillRect(fx - 1, 648, 2, 8);
    }
    for (let i = 0; i < garden.plots.length; i += 1) drawBed(garden, i, time);
    drawSeedShop(garden);
    drawRightPanel(garden, time);
    drawTopBar(garden);
    drawLog(garden);

    // Particles: falling water drops and harvest sparkles.
    for (const p of view.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The watering can in hand, following the pointer over the garden.
    if (screen === SCREEN_PLAY && view.pointer) {
      const { x, y } = view.pointer;
      const overGarden = x >= BEDS.x - 10 && x <= BEDS.x + 6 * BEDS.plot + 5 * BEDS.gap + 10
        && y >= BEDS.y - 10 && y <= BEDS.y + 4 * BEDS.plot + 3 * BEDS.gap + 10;
      if (overGarden) drawCan(ctx, x + 30, y - 6, 0.9, view.pointer.down, time);
    }

    if (view.showHelp) drawHelp();
    else if (screen === SCREEN_TITLE) {
      drawOverlay('🌱 Season Garden', [
        'Plant, water and harvest through four seasons.',
        'Each crop has its own schedule — plant what the season loves.',
        'Earn 200 coins in 32 days to win the year.',
        '',
        `Best harvest so far: ${view.best} coins`,
        '',
        'Click or press Space to start gardening.',
      ], null);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('Paused', ['The garden waits for you.', 'Press P or click to keep gardening.'], null);
    } else if (screen === SCREEN_OVER) {
      drawOverlay(
        garden.won ? '🎉 A bountiful year!' : '🍂 The year is over',
        [
          `You harvested ${garden.harvested} crops and earned ${garden.earned} coins.`,
          garden.won ? 'Goal met — 200 coins! The village feasts on your harvest.' : `The goal was ${GOAL_COINS} coins — plant what the season loves next year!`,
          `Best harvest so far: ${Math.max(view.best, garden.earned)} coins`,
        ],
        'Play again',
      );
    }
  }

  return { draw, drawPlant };
}
