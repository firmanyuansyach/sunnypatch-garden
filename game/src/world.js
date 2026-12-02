// Sunnypatch Garden — the world: plots, seeds, water, seasons and the day
// cycle. No drawing and no input here, so the rules can be staged, tested
// and autopiloted exactly the same way the player plays them.
import { BEDS, CAN_CAPACITY, COLS, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS } from './config.js';
import { makeRandom, pickRandom } from './random.js';

export const PLOT_COUNT = BEDS * COLS;

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function daysNeeded(cropId, day) {
  const crop = CROPS[cropId];
  const season = seasonOf(day).id;
  let need = crop.days;
  if (season === crop.worst) need += 1;
  if (season === crop.best) need -= 1;
  return Math.max(1, need);
}

export function sellValue(cropId, day) {
  const crop = CROPS[cropId];
  const bonus = seasonOf(day).id === crop.best ? 1.25 : 1;
  return Math.round(crop.sell * bonus);
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    can: CAN_CAPACITY,
    seeds: { ...START_SEEDS },
    harvest: { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => ({ crop: null, growth: 0, need: 0, moist: 0, weed: false })),
    dailyCoins: 0,
    totalPlanted: 0,
    totalHarvested: 0,
    weedsCleared: 0,
    message: 'Welcome to Sunnypatch! Plant a seed, water it, and watch it grow.',
    over: false,
  };
}

/** Growth stage 0 = empty, 1 = seed, 2 = sprout, 3 = growing, 4 = ready. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= plot.need) return 4;
  if (plot.growth === 0) return 1;
  return plot.growth / plot.need < 0.5 ? 2 : 3;
}

export function isReady(plot) {
  return plot.crop !== null && plot.growth >= plot.need;
}

export function plant(world, index, cropId) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, msg: 'No such bed.' };
  if (plot.crop) return { ok: false, msg: 'Something already grows here.' };
  if (plot.weed) return { ok: false, msg: 'Clear the weed first (shovel).' };
  if ((world.seeds[cropId] ?? 0) <= 0) return { ok: false, msg: `No ${CROPS[cropId].short} seeds left — buy more in the shop.` };
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.need = daysNeeded(cropId, world.day);
  world.totalPlanted += 1;
  world.message = `Planted ${CROPS[cropId].name}. Water it so it grows!`;
  return { ok: true, msg: world.message };
}

export function water(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, msg: 'No such bed.' };
  if (world.can <= 0) return { ok: false, msg: 'The can is empty — click the pond to refill.' };
  if (plot.moist >= 2) return { ok: false, msg: 'This soil is already soaked.' };
  world.can -= 1;
  plot.moist = 2;
  world.message = plot.crop ? `Watered the ${CROPS[plot.crop].short}. Soil stays moist for 2 days.` : 'Watered the soil. Plant something here!';
  return { ok: true, msg: world.message };
}

export function harvest(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return { ok: false, msg: 'Nothing to harvest here.' };
  if (!isReady(plot)) return { ok: false, msg: `The ${CROPS[plot.crop].short} is not ripe yet.` };
  const value = sellValue(plot.crop, world.day);
  const cropId = plot.crop;
  world.coins += value;
  world.dailyCoins += value;
  world.harvest[cropId] += 1;
  world.totalHarvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.need = 0;
  plot.moist = 0;
  world.message = `Harvested a ${CROPS[cropId].name} for ${value} coins!`;
  return { ok: true, msg: world.message, value, crop: cropId };
}

export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, msg: 'No such bed.' };
  if (plot.weed) {
    plot.weed = false;
    world.weedsCleared += 1;
    world.message = 'Weed cleared. The bed can breathe again.';
    return { ok: true, msg: world.message };
  }
  if (plot.crop) {
    const name = CROPS[plot.crop].name;
    plot.crop = null;
    plot.growth = 0;
    plot.need = 0;
    world.message = `Uprooted the ${name}.`;
    return { ok: true, msg: world.message };
  }
  return { ok: false, msg: 'This bed is already clear.' };
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.price) return { ok: false, msg: `Not enough coins for ${crop.name} seeds (${crop.price}c).` };
  world.coins -= crop.price;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  world.message = `Bought 1 ${crop.name} seed for ${crop.price} coins.`;
  return { ok: true, msg: world.message };
}

export function refillCan(world) {
  if (world.can >= CAN_CAPACITY) return { ok: false, msg: 'The can is already full.' };
  world.can = CAN_CAPACITY;
  world.message = 'Can refilled at the pond. Fresh water, free as rain.';
  return { ok: true, msg: world.message };
}

/** Advance to the next day: watered crops grow, soil dries, weeds sprout. */
export function endDay(world) {
  let grew = 0;
  let ripened = 0;
  for (const plot of world.plots) {
    if (plot.crop && !plot.weed && plot.moist > 0) {
      const wasReady = isReady(plot);
      plot.growth += 1;
      grew += 1;
      if (!wasReady && isReady(plot)) ripened += 1;
    }
    if (plot.moist > 0) plot.moist -= 1;
  }
  const seasonBefore = seasonOf(world.day).id;
  world.day += 1;
  const seasonAfter = world.day > TOTAL_DAYS ? null : seasonOf(world.day).id;
  const seasonChanged = seasonAfter !== null && seasonAfter !== seasonBefore;
  // 0–2 weeds sprout on random beds that have none.
  const weedSpots = world.plots.map((p, i) => (p.weed ? -1 : i)).filter((i) => i >= 0);
  const weedCount = Math.floor(world.rng() * 3);
  for (let n = 0; n < weedCount && weedSpots.length > 0; n += 1) {
    const at = Math.floor(world.rng() * weedSpots.length);
    world.plots[weedSpots.splice(at, 1)[0]].weed = true;
  }
  const summary = {
    day: world.day,
    grew,
    ripened,
    weeds: weedCount,
    coins: world.dailyCoins,
    seasonChanged,
    season: seasonAfter,
    festival: world.day > TOTAL_DAYS,
  };
  world.dailyCoins = 0;
  if (summary.festival) {
    world.over = true;
    world.message = 'The Harvest Festival is here!';
  } else if (seasonChanged) {
    world.message = `${SEASONS.find((s) => s.id === seasonAfter).name} has arrived! New season, new favourites.`;
  } else {
    world.message = `Day ${world.day} — ${grew} crops grew, ${ripened} ripened, ${weedCount} weeds sprouted.`;
  }
  return summary;
}

/** Festival grade from the final coin count. */
export function festivalGrade(world) {
  const coins = world.coins;
  if (coins >= 800) return { title: 'Legend of Sunnypatch', stars: 3 };
  if (coins >= 500) return { title: 'Master Gardener', stars: 3 };
  if (coins >= 300) return { title: 'Fine Gardener', stars: 2 };
  if (coins >= 180) return { title: 'Keen Sprout', stars: 1 };
  return { title: 'Brave Beginner', stars: 1 };
}

/** Simple autopilot: water thirsty beds, harvest the ripe, plant the
 * season’s favourite where there is room. Used only to stage screenshots. */
export function autopilotDay(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (isReady(plot)) harvest(world, i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.weed) clearPlot(world, i);
  }
  const season = seasonOf(world.day).id;
  const favourite = CROP_ORDER.find((id) => CROPS[id].best === season) ?? 'radish';
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop && !plot.weed) {
      // Favourite first, then any seed on hand, then buy the favourite
      // (or the cheapest affordable crop) when the pouch is empty.
      let crop = favourite;
      if ((world.seeds[crop] ?? 0) <= 0) {
        crop = CROP_ORDER.find((id) => (world.seeds[id] ?? 0) > 0)
          ?? (world.coins >= CROPS[favourite].price ? favourite : CROP_ORDER.find((id) => world.coins >= CROPS[id].price))
          ?? favourite;
      }
      if ((world.seeds[crop] ?? 0) <= 0) {
        if (world.coins < CROPS[crop].price) break;
        buySeed(world, crop);
      } else if (world.coins >= CROPS[crop].price && (world.seeds[crop] ?? 0) <= 1) {
        buySeed(world, crop);
      }
      plant(world, i, crop);
    }
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && plot.moist === 0) {
      if (world.can <= 0) refillCan(world);
      water(world, i);
    }
  }
}

export { pickRandom };
