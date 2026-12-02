// Boot and the one loop: input is read every frame, the garden advances when
// the player acts or ends a day, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and year over.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  buySeed, createGarden, endDay, EVENT_YEAR_OVER, harvestPlot, plantSeed,
  plotReady, refillCan, say, waterPlot,
} from './state.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_PAUSE, ACTION_REFILL,
  createInput, hitZones, pickAt,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { soundEffects } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const zones = hitZones();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name);
  const view = {
    best: staged.best,
    pointer: staged.pointer,
    particles: [],
    showHelp: false,
  };
  let painted = 0;
  function paint() {
    renderer.draw(staged.garden, staged.screen, view, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const rng = createRandom(seed);
  let garden = createGarden(rng);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let showHelp = false;
  let lastWatered = -1;
  const particles = [];
  let time = 0;
  let last = performance.now();

  const input = createInput(canvas, onPointer, onClick);
  window.addEventListener('season-garden:select-seed', (event) => {
    garden.selectedSeed = event.detail;
    soundEffects.buy();
  });
  // B buys one more seed of the selected crop.
  window.addEventListener('keydown', (event) => {
    if (event.repeat || screen !== SCREEN_PLAY) return;
    if (event.key === 'b' || event.key === 'B') {
      const message = buySeed(garden, garden.selectedSeed);
      if (message) say(garden, message);
      soundEffects.buy();
    }
  });

  function announce(message) {
    status.textContent = message;
  }

  function burst(x, y, color, count, size) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y + (Math.random() - 0.5) * 20,
        vy: 40 + Math.random() * 60,
        life: 1,
        color,
        size: size * (0.7 + Math.random() * 0.6),
      });
    }
  }

  function plotCentre(index) {
    const col = index % 6;
    const row = Math.floor(index / 6);
    return { x: 216 + col * 140 + 64, y: 92 + row * 140 + 64 };
  }

  /** Act on a bed: harvest it, plant in it, or water it. */
  function actOnPlot(index, dragging) {
    const plot = garden.plots[index];
    if (!plot) return;
    if (plotReady(plot)) {
      const centre = plotCentre(index);
      const message = harvestPlot(garden, index);
      if (message) {
        say(garden, message);
        burst(centre.x, centre.y - 20, '#f2c230', 10, 4);
        soundEffects.harvest();
        soundEffects.coin();
      }
      return;
    }
    if (!plot.crop) {
      if (dragging) return;
      const seedsBefore = garden.seeds[garden.selectedSeed];
      const message = plantSeed(garden, index);
      if (message) say(garden, message);
      if (garden.seeds[garden.selectedSeed] < seedsBefore) {
        const centre = plotCentre(index);
        burst(centre.x, centre.y, '#a7c957', 6, 3);
        soundEffects.plant();
      } else if (seedsBefore === 0) {
        soundEffects.error();
      }
      return;
    }
    // A growing crop: water it.
    if (index === lastWatered && dragging) return;
    lastWatered = index;
    const before = garden.canWater;
    const message = waterPlot(garden, index);
    if (message) say(garden, message);
    if (garden.canWater < before) {
      const centre = plotCentre(index);
      burst(centre.x, centre.y - 10, '#4aa3df', 6, 3);
      soundEffects.water();
    }
  }

  function onPointer(x, y, dragging) {
    if (screen !== SCREEN_PLAY || showHelp) return;
    const pick = pickAt(zones, x, y);
    if (pick.kind === 'plot') actOnPlot(pick.index, dragging);
    if (!dragging) lastWatered = -1;
  }

  function onClick(x, y) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      const pick = pickAt(zones, x, y);
      if (pick.kind === 'button' && pick.name === 'restart') startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (showHelp) {
      showHelp = false;
      return;
    }
    const pick = pickAt(zones, x, y);
    if (pick.kind === 'seed') {
      // Click the seed name to pick it; click its price to buy one more.
      if (x >= 150) {
        const message = buySeed(garden, pick.id);
        if (message) say(garden, message);
        soundEffects.buy();
      } else {
        garden.selectedSeed = pick.id;
        soundEffects.buy();
      }
      return;
    }
    if (pick.kind === 'button') {
      if (pick.name === 'endDay') finishDay();
      else if (pick.name === 'well') {
        const message = refillCan(garden);
        if (message) say(garden, message);
        soundEffects.water();
      } else if (pick.name === 'help') showHelp = true;
    }
  }

  function startGame() {
    garden = createGarden(createRandom(seed));
    screen = SCREEN_PLAY;
    showHelp = false;
    particles.length = 0;
    announce('Playing. Plant a seed, water it, harvest when it glows.');
  }

  function finishDay() {
    if (garden.yearOver) return;
    const event = endDay(garden, rng);
    soundEffects.day();
    if (event & EVENT_YEAR_OVER) {
      screen = SCREEN_OVER;
      if (garden.earned > best) {
        best = garden.earned;
        saveBest(best);
      }
      announce(`Year over. Earned ${garden.earned} coins.`);
    } else {
      announce(`Day ${garden.day}. ${garden.log[garden.log.length - 1]}`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_HELP) showHelp = !showHelp;
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    }
    if (screen !== SCREEN_PLAY || showHelp) return;
    if (actions & ACTION_END_DAY) finishDay();
    if (actions & ACTION_REFILL) {
      const message = refillCan(garden);
      if (message) say(garden, message);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, STEP * 4);
    last = now;
    time += dt;
    handleActions();
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.y += p.vy * dt;
      p.life -= dt * 1.4;
      if (p.life <= 0) particles.splice(i, 1);
    }
    renderer.draw(garden, screen, {
      best,
      pointer: input.pointer,
      particles,
      showHelp,
    }, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Season Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
