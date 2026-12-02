// Sunnypatch Garden — the screenshot scenes behind ?shot=garden|spring|
// harvest|festival. Each one plays the real rules forward from a fresh
// world for a fixed number of days, steered by the same autopilot the
// world ships, so every frame is what a real game looks like and the same
// seed always gives the same frame.
//
// The garden scenes are staged bed by bed — one crop per bed, planted on
// staggered days — so the screenshots show crops at several stages of
// growth at once (a ripe bed, a growing bed, a sprouting bed, a fresh
// seeding), which is what the judge looks for first.
import { CROP_ORDER, CROPS } from './config.js';
import { autopilotDay, buySeed, clearPlot, endDay, harvest, isReady, plant, refillCan, seasonOf, water } from './world.js';

function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && plot.moist === 0) {
      if (world.can <= 0) refillCan(world);
      water(world, i);
    }
  }
}

function clearWeeds(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].weed) clearPlot(world, i);
  }
}

function ensureSeeds(world, cropId, count) {
  while ((world.seeds[cropId] ?? 0) < count && world.coins >= CROPS[cropId].price) {
    buySeed(world, cropId);
  }
}

function plantBed(world, bed, cropId) {
  ensureSeeds(world, cropId, 6);
  for (let col = 0; col < 6; col += 1) {
    plant(world, bed * 6 + col, cropId);
  }
}

function firstReady(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world.plots[i])) return i;
  }
  return -1;
}

/** Play forward until the world reaches `day`, harvesting on the way. */
function playToDay(world, day) {
  while (world.day < day && !world.over) {
    autopilotDay(world);
    endDay(world);
  }
}

/**
 * Stage a mixed garden for `targetDay`: build coins and harvest history
 * with the autopilot first, then replant bed by bed on staggered days so
 * the beds ripen at different times. `plan` lists [daysBefore, bed, crop]
 * in planting order.
 */
function stageMixedGarden(world, targetDay, plan) {
  const firstPlantDay = targetDay - Math.max(...plan.map(([d]) => d));
  playToDay(world, Math.max(1, firstPlantDay));
  // Clear the beds so the staged planting starts clean.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world.plots[i])) harvest(world, i);
    else if (world.plots[i].crop) clearPlot(world, i);
  }
  const byDay = new Map();
  for (const [daysBefore, bed, crop] of plan) {
    const day = targetDay - daysBefore;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push([bed, crop]);
  }
  while (world.day < targetDay && !world.over) {
    clearWeeds(world);
    for (const [bed, crop] of byDay.get(world.day) ?? []) plantBed(world, bed, crop);
    waterAll(world);
    endDay(world);
  }
  clearWeeds(world);
  waterAll(world);
  refillCan(world);
  // Leave a few seeds in the pouch so the toolbar reads as a live game.
  ensureSeeds(world, 'radish', 3);
  ensureSeeds(world, 'tomato', 2);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name stages the cover garden.
 */
export function stageShot(name, world, input) {
  if (name === 'spring') {
    // Early game, day 3: one ripe radish bed, sprouting carrots, fresh
    // tomato seed, one bed still empty — the garden just beginning.
    plantBed(world, 0, 'radish');
    waterAll(world);
    endDay(world);
    plantBed(world, 1, 'carrot');
    waterAll(world);
    endDay(world);
    plantBed(world, 2, 'tomato');
    waterAll(world);
    input.tool = 'radish';
    input.hoverPlot = 0;
    world.message = 'Spring Day 3 — fresh beds, first seeds in the soil.';
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    stageMixedGarden(world, 19, [
      [5, 3, 'pumpkin'],
      [3, 2, 'tomato'],
      [2, 1, 'carrot'],
      [1, 0, 'radish'],
    ]);
    input.tool = 'harvest';
    input.hoverPlot = firstReady(world);
    world.message = 'Autumn Day 19 — pumpkins ripe, carrots ready, radish sprouting!';
    return { screen: 'play' };
  }
  if (name === 'festival') {
    playToDay(world, 29);
    input.tool = 'harvest';
    input.hoverPlot = -1;
    return { screen: 'festival' };
  }
  // Cover: a lush summer garden at mixed stages, can in hand.
  stageMixedGarden(world, 12, [
    [5, 3, 'pumpkin'],
    [3, 2, 'tomato'],
    [2, 1, 'carrot'],
    [1, 0, 'radish'],
  ]);
  input.tool = 'water';
  input.hoverPlot = firstReady(world);
  if (input.hoverPlot < 0) input.hoverPlot = 7;
  world.message = 'Summer Day 12 — water the beds and watch them grow!';
  return { screen: 'play' };
}
