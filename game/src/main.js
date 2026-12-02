// Sunnypatch Garden — the loop: screens (title, play, day summary,
// festival), clicks and keys, and the ?shot= scenes that stage the
// screenshots. The world does the rules; this file only drives it.
import { VIEW } from './config.js';
import { createInput, eventPoint, plotAt, pondAt, TOOL_KEYS } from './input.js';
import { createWorld, buySeed, clearPlot, endDay, festivalGrade, harvest, plant, refillCan, water } from './world.js';
import { stageShot } from './shots.js';
import { END_DAY, FESTIVAL_AGAIN, SUMMARY_OK, TITLE_START, render, shopButtonRect, spawnCoins, spawnDrops, spawnSparkle, toolButtonRect } from './render.js';
import { sounds, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shotName = params.get('shot');

let world = createWorld(seed);
const input = createInput();
let screen = 'title';
let summary = null;
let lastTime = 0;
let shotReady = false;

function plotScreenCenter(index) {
  // Recomputed here from the garden layout so clicks and particles agree.
  const bed = Math.floor(index / 6);
  const col = index % 6;
  return { x: 176 + col * 138 + 64, y: 96 + bed * 130 + 59 };
}

function startGame() {
  world = createWorld(seed);
  input.tool = 'radish';
  input.hoverPlot = -1;
  screen = 'play';
  summary = null;
  world.message = 'Day 1 — plant your first seeds, then water them!';
}

function endDayFlow() {
  summary = endDay(world);
  sounds.day();
  screen = 'summary';
}

function applyTool(index) {
  const tool = input.tool;
  if (tool === 'water') {
    const res = water(world, index);
    if (res.ok) {
      sounds.water();
      const c = plotScreenCenter(index);
      spawnDrops(c.x, c.y);
    } else sounds.error();
    world.message = res.msg;
    return;
  }
  if (tool === 'harvest') {
    const res = harvest(world, index);
    if (res.ok) {
      sounds.harvest();
      sounds.coin();
      const c = plotScreenCenter(index);
      spawnCoins(c.x, c.y);
      spawnSparkle(c.x, c.y);
    } else sounds.error();
    world.message = res.msg;
    return;
  }
  if (tool === 'shovel') {
    const res = clearPlot(world, index);
    if (res.ok) sounds.shovel();
    else sounds.error();
    world.message = res.msg;
    return;
  }
  const res = plant(world, index, tool);
  if (res.ok) {
    sounds.plant();
    const c = plotScreenCenter(index);
    spawnSparkle(c.x, c.y, '#7cc35a');
  } else sounds.error();
  world.message = res.msg;
}

function inside(point, rect) {
  return point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h;
}

canvas.addEventListener('mousemove', (event) => {
  const point = eventPoint(canvas, event);
  input.mouse = { x: point.x, y: point.y, inside: true };
  input.hoverPlot = screen === 'play' ? plotAt(point.x, point.y) : -1;
});

canvas.addEventListener('mouseleave', () => {
  input.mouse.inside = false;
  input.hoverPlot = -1;
});

canvas.addEventListener('click', (event) => {
  const point = eventPoint(canvas, event);
  if (screen === 'title') {
    if (inside(point, TITLE_START)) startGame();
    return;
  }
  if (screen === 'summary' && summary) {
    if (inside(point, SUMMARY_OK)) {
      if (summary.festival) {
        world.festivalGrade = festivalGrade(world);
        screen = 'festival';
      } else {
        screen = 'play';
      }
      summary = null;
    }
    return;
  }
  if (screen === 'festival') {
    if (inside(point, FESTIVAL_AGAIN)) startGame();
    return;
  }
  // Play screen.
  for (let i = 0; i < 7; i += 1) {
    if (inside(point, toolButtonRect(i))) {
      input.tool = ['radish', 'carrot', 'tomato', 'pumpkin', 'water', 'harvest', 'shovel'][i];
      return;
    }
  }
  for (let i = 0; i < 4; i += 1) {
    if (inside(point, shopButtonRect(i))) {
      const res = buySeed(world, ['radish', 'carrot', 'tomato', 'pumpkin'][i]);
      if (res.ok) {
        sounds.coin();
        input.tool = ['radish', 'carrot', 'tomato', 'pumpkin'][i];
      } else sounds.error();
      world.message = res.msg;
      return;
    }
  }
  if (inside(point, END_DAY)) {
    endDayFlow();
    return;
  }
  if (pondAt(point.x, point.y)) {
    const res = refillCan(world);
    if (res.ok) sounds.water();
    else sounds.error();
    world.message = res.msg;
    return;
  }
  const index = plotAt(point.x, point.y);
  if (index >= 0) applyTool(index);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    const muted = toggleMute();
    world.message = muted ? 'Sound off.' : 'Sound on.';
    return;
  }
  if (screen === 'title' && (key === 'enter' || key === ' ')) {
    startGame();
    return;
  }
  if (screen === 'summary' && (key === 'enter' || key === ' ')) {
    if (summary && summary.festival) {
      world.festivalGrade = festivalGrade(world);
      screen = 'festival';
    } else {
      screen = 'play';
    }
    summary = null;
    return;
  }
  if (screen === 'festival' && key === 'enter') {
    startGame();
    return;
  }
  if (screen !== 'play') return;
  if (TOOL_KEYS[key]) {
    input.tool = TOOL_KEYS[key];
    return;
  }
  if (key === ' ') {
    event.preventDefault();
    endDayFlow();
  }
});

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
  lastTime = time;
  render(ctx, world, input, screen, summary, dt);
  if (shotName && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  if (!shotName && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// Staged screenshot scenes play the real rules forward; anything else
// opens on the title screen over a lush garden backdrop.
if (shotName) {
  const staged = stageShot(shotName, world, input);
  screen = staged.screen;
  if (screen === 'festival') world.festivalGrade = festivalGrade(world);
} else {
  stageShot('garden', world, input);
}
window.__game = { get world() { return world; }, get screen() { return screen; } };
requestAnimationFrame(frame);
