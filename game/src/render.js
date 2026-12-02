// Sunnypatch Garden — everything the player sees, drawn on one canvas:
// the beds with crops at every stage, the gardener with the watering can,
// the seed shop, the harvest inventory and the season calendar. No images,
// no fonts from the network: every plant and panel is drawn in code.
import { BEDS, CAN_CAPACITY, COLS, CROPS, CROP_ORDER, DAYS_PER_SEASON, GARDEN, GOAL_COINS, POND, SEASONS, TOTAL_DAYS, VIEW } from './config.js';
import { isReady, seasonOf, sellValue, stageOf } from './world.js';

export const TOOLBAR = { x: 8, y: 88, w: 152, buttonH: 66, gap: 8 };
export const PANEL = { x: 1010, y: 88, w: 262, h: 632 };
export const END_DAY = { x: 1010, y: 600, w: 262, h: 52 };
export const TITLE_START = { x: 490, y: 560, w: 300, h: 64 };
export const SUMMARY_OK = { x: 490, y: 560, w: 300, h: 64 };
export const FESTIVAL_AGAIN = { x: 490, y: 620, w: 300, h: 64 };

const FONT = "'Trebuchet MS', Verdana, sans-serif";
const particles = [];

export function spawnDrops(x, y) {
  for (let i = 0; i < 10; i += 1) {
    particles.push({ x: x + (Math.random() - 0.5) * 50, y, vx: (Math.random() - 0.5) * 20, vy: 60 + Math.random() * 60, life: 0.7, color: '#5db9e8', size: 3, kind: 'drop' });
  }
}

export function spawnSparkle(x, y, color) {
  for (let i = 0; i < 8; i += 1) {
    particles.push({ x: x + (Math.random() - 0.5) * 70, y: y + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 30, life: 0.8, color: color ?? '#ffd23e', size: 3, kind: 'spark' });
  }
}

export function spawnCoins(x, y) {
  for (let i = 0; i < 6; i += 1) {
    particles.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -70 - Math.random() * 50, life: 0.9, color: '#ffd23e', size: 5, kind: 'coin' });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'coin' ? 160 * dt : 0;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Where each tool button sits, in the same order as the toolbar draws them. */
export function toolButtonRect(index) {
  return { x: TOOLBAR.x, y: TOOLBAR.y + 30 + index * (TOOLBAR.buttonH + TOOLBAR.gap), w: TOOLBAR.w, h: TOOLBAR.buttonH };
}

export function shopButtonRect(index) {
  return { x: PANEL.x + 182, y: PANEL.y + 96 + index * 62, w: 68, h: 34 };
}

function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const fruit = crop.fruit;
  const leaf = crop.leaf;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  if (stage === 1) {
    ctx.fillStyle = crop.seed;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -16, -16, -20);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -16, 16, -20);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-14, -20, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(14, -20, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 3) {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-12, -18, 12, 7, -0.5, 0, Math.PI * 2);
    ctx.ellipse(12, -18, 12, 7, 0.5, 0, Math.PI * 2);
    ctx.ellipse(0, -26, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fruit;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Ready: full plant, big fruit, golden glow.
    ctx.fillStyle = '#ffe9a8';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, -16, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-16, -24, 15, 8, -0.5, 0, Math.PI * 2);
    ctx.ellipse(16, -24, 15, 8, 0.5, 0, Math.PI * 2);
    ctx.ellipse(0, -34, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (crop.id === 'pumpkin') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.ellipse(0, -10, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d18a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.quadraticCurveTo(-10, -10, -8, 6);
      ctx.moveTo(8, -26);
      ctx.quadraticCurveTo(10, -10, 8, 6);
      ctx.stroke();
    } else if (crop.id === 'tomato') {
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-12, -8], [12, -12], [0, -2]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(10, -6);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(-8, -4, 11, 0, Math.PI * 2);
      ctx.arc(10, -8, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, baseY) {
  ctx.strokeStyle = '#2c6e2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const dx of [-14, -5, 5, 14]) {
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx * 1.4, baseY - 22, cx + dx * 1.8, baseY - 30);
  }
  ctx.stroke();
  ctx.fillStyle = '#7a1f1f';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('WEED!', cx, baseY - 38);
}

function drawPlot(ctx, world, index, hover) {
  const bed = Math.floor(index / COLS);
  const col = index % COLS;
  const x = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
  const y = GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY);
  const plot = world.plots[index];
  const season = seasonOf(world.day);
  ctx.fillStyle = plot.moist > 0 ? '#5d3d22' : season.soil;
  roundRect(ctx, x, y, GARDEN.plotW, GARDEN.plotH, 10);
  ctx.fill();
  ctx.strokeStyle = hover ? '#ffd23e' : 'rgba(0,0,0,0.25)';
  ctx.lineWidth = hover ? 4 : 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (const fy of [y + 30, y + 58, y + 86]) {
    ctx.beginPath();
    ctx.moveTo(x + 10, fy);
    ctx.lineTo(x + GARDEN.plotW - 10, fy);
    ctx.stroke();
  }
  const cx = x + GARDEN.plotW / 2;
  const baseY = y + GARDEN.plotH - 22;
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    drawPlant(ctx, crop, stageOf(plot), cx, baseY, 1);
    if (isReady(plot)) {
      text(ctx, 'READY!', cx, y + 16, 14, '#ffe9a8', 'center');
      text(ctx, `${crop.short} • ${sellValue(plot.crop, world.day)}c`, cx, y + GARDEN.plotH - 6, 12, '#ffffff', 'center');
    } else {
      text(ctx, `${crop.short} ${plot.growth}/${plot.need}d`, cx, y + 16, 13, '#ffffff', 'center');
    }
  } else if (plot.weed) {
    drawWeed(ctx, cx, baseY);
  } else {
    text(ctx, 'empty bed', cx, y + GARDEN.plotH / 2, 13, 'rgba(255,255,255,0.55)', 'center');
  }
  if (plot.moist > 0) {
    ctx.fillStyle = '#5db9e8';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('💧', x + 8, y + 18);
  }
}

function drawGardener(ctx, tool, hoverPlot, world) {
  const gx = 520;
  const gy = 726;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 2, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green overalls, straw hat.
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, gx - 22, gy - 52, 44, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(gx, gy - 64, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(gx, gy - 72, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5f36';
  ctx.fillRect(gx - 16, gy - 78, 32, 6);
  // Arm + watering can when the can is the tool.
  if (tool === 'water') {
    ctx.strokeStyle = '#3f7d3a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(gx + 18, gy - 40);
    ctx.lineTo(gx + 44, gy - 58);
    ctx.stroke();
    ctx.fillStyle = '#7fb3e8';
    roundRect(ctx, gx + 40, gy - 74, 34, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#5a8fc0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx + 74, gy - 66);
    ctx.lineTo(gx + 88, gy - 56);
    ctx.stroke();
    if (hoverPlot >= 0) {
      const bed = Math.floor(hoverPlot / COLS);
      const col = hoverPlot % COLS;
      const px = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX) + GARDEN.plotW / 2;
      const py = GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY) + 40;
      ctx.strokeStyle = 'rgba(93,185,232,0.7)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx + 88, gy - 56);
      ctx.quadraticCurveTo((gx + 88 + px) / 2, Math.min(gy - 56, py) - 120, px, py);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  text(ctx, world.can >= 0 ? `Can: ${world.can}/${CAN_CAPACITY}` : '', gx, gy - 92, 13, '#ffffff', 'center');
}

function drawTopBar(ctx, world) {
  const season = seasonOf(world.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW.width, 72);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 68, VIEW.width, 4);
  text(ctx, '🌻 SUNNYPATCH GARDEN', 16, 26, 26, '#2c4a2e');
  text(ctx, 'Plant • Water • Harvest • Four seasons, one festival', 16, 54, 13, '#4a6b4a', 'left', false);
  // Season calendar: 4 seasons x 7 day dots, current day lit.
  const calX = 470;
  text(ctx, 'SEASON CALENDAR', calX, 18, 12, '#2c4a2e', 'left');
  SEASONS.forEach((s, si) => {
    const bx = calX + si * 108;
    const active = s.id === season.id;
    ctx.fillStyle = active ? '#ffffff' : 'rgba(255,255,255,0.45)';
    roundRect(ctx, bx, 28, 100, 34, 8);
    ctx.fill();
    text(ctx, s.name.slice(0, 3).toUpperCase(), bx + 8, 45, 12, active ? '#2c4a2e' : '#5a6b5a');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = si * DAYS_PER_SEASON + d + 1;
      const dx = bx + 34 + d * 9;
      ctx.fillStyle = dayNum === world.day ? '#e2543e' : dayNum < world.day ? '#2c4a2e' : 'rgba(44,74,46,0.3)';
      ctx.beginPath();
      ctx.arc(dx, 45, dayNum === world.day ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Coins + goal.
  const coinsX = 1010;
  text(ctx, `🪙 ${world.coins} coins`, coinsX, 24, 22, '#2c4a2e');
  const goalW = 250;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, coinsX, 40, goalW, 16, 8);
  ctx.fill();
  ctx.fillStyle = world.coins >= GOAL_COINS ? '#ffd23e' : '#3f9e4d';
  roundRect(ctx, coinsX, 40, goalW * Math.min(1, world.coins / GOAL_COINS), 16, 8);
  ctx.fill();
  text(ctx, `Festival goal ${GOAL_COINS}c — Day ${world.day}/${TOTAL_DAYS} • ${season.name}`, coinsX, 66, 12, '#2c4a2e', 'left', false);
}

function drawToolbar(ctx, world, input) {
  text(ctx, 'TOOLS', TOOLBAR.x, TOOLBAR.y + 12, 15, '#ffffff');
  const tools = [
    ...CROP_ORDER.map((id) => ({ id, label: CROPS[id].short, sub: `${world.seeds[id]} seeds`, color: CROPS[id].fruit })),
    { id: 'water', label: '💧 Watering can', sub: `${world.can}/${CAN_CAPACITY} pours`, color: '#5db9e8' },
    { id: 'harvest', label: '✋ Harvest hand', sub: 'pick ripe crops', color: '#ffd23e' },
    { id: 'shovel', label: '⛏ Shovel', sub: 'clear weeds', color: '#b08968' },
  ];
  tools.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const selected = input.tool === tool.id;
    ctx.fillStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.92)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e2543e' : 'rgba(0,0,0,0.2)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.arc(r.x + 18, r.y + 20, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, tool.label, r.x + 34, r.y + 20, 14, '#2c4a2e');
    text(ctx, tool.sub, r.x + 34, r.y + 44, 12, '#5a6b5a', 'left', false);
    text(ctx, `${i + 1}`, r.x + r.w - 14, r.y + 16, 11, '#8a97a8', 'center', false);
  });
  text(ctx, 'Keys 1-4 seeds • Q can', TOOLBAR.x, TOOLBAR.y + 30 + tools.length * (TOOLBAR.buttonH + TOOLBAR.gap) + 6, 11, 'rgba(255,255,255,0.75)', 'left', false);
  text(ctx, 'E harvest • R shovel', TOOLBAR.x, TOOLBAR.y + 30 + tools.length * (TOOLBAR.buttonH + TOOLBAR.gap) + 24, 11, 'rgba(255,255,255,0.75)', 'left', false);
  text(ctx, 'Space = end day', TOOLBAR.x, TOOLBAR.y + 30 + tools.length * (TOOLBAR.buttonH + TOOLBAR.gap) + 42, 11, 'rgba(255,255,255,0.75)', 'left', false);
}

function drawPanel(ctx, world) {
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  text(ctx, '🌱 SEED SHOP & HARVEST', PANEL.x + 14, PANEL.y + 22, 15, '#2c4a2e');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = PANEL.y + 52 + i * 62;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(PANEL.x + 26, y + 8, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, PANEL.x + 42, y + 2, 14, '#2c4a2e');
    text(ctx, `${crop.days}d • sells ${crop.sell}c • best in ${crop.best}`, PANEL.x + 42, y + 20, 11, '#5a6b5a', 'left', false);
    text(ctx, `🌰 ${world.seeds[id]} seeds   🧺 ${world.harvest[id]} picked`, PANEL.x + 14, y + 40, 12, '#2c4a2e', 'left', false);
    const b = shopButtonRect(i);
    ctx.fillStyle = world.coins >= crop.price ? '#3f9e4d' : '#b9c4b9';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    text(ctx, `Buy ${crop.price}c`, b.x + b.w / 2, b.y + b.h / 2 + 1, 13, '#ffffff', 'center');
  });
  // Water tank.
  const tankY = PANEL.y + 310;
  text(ctx, `💧 Watering can: ${world.can}/${CAN_CAPACITY}`, PANEL.x + 14, tankY, 13, '#2c4a2e');
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, PANEL.x + 14, tankY + 12, PANEL.w - 28, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5db9e8';
  roundRect(ctx, PANEL.x + 14, tankY + 12, (PANEL.w - 28) * (world.can / CAN_CAPACITY), 14, 7);
  ctx.fill();
  text(ctx, 'Refill free at the pond (bottom left).', PANEL.x + 14, tankY + 42, 11, '#5a6b5a', 'left', false);
  // End day button.
  ctx.fillStyle = '#e2543e';
  roundRect(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 10);
  ctx.fill();
  text(ctx, '🌙 END DAY  →', END_DAY.x + END_DAY.w / 2, END_DAY.y + END_DAY.h / 2 + 1, 20, '#ffffff', 'center');
  text(ctx, `Planted ${world.totalPlanted} • Picked ${world.totalHarvested} • Weeds cleared ${world.weedsCleared}`, PANEL.x + 14, END_DAY.y + 76, 12, '#2c4a2e', 'left', false);
}

function drawPond(ctx) {
  ctx.fillStyle = '#7cc4e8';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a5dcff';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2 - 20, POND.y + POND.h / 2 - 8, 60, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '💧 POND — click to refill can', POND.x + POND.w / 2, POND.y + POND.h / 2 + 2, 13, '#1d4e6b', 'center');
}

function drawMessage(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 176, 728, 820, 56, 10);
  ctx.fill();
  text(ctx, world.message, 194, 756, 15, '#ffffff', 'left', false);
}

function drawHoverTip(ctx, world, input) {
  if (input.hoverPlot < 0) return;
  const plot = world.plots[input.hoverPlot];
  if (!plot.crop && !plot.weed) return;
  const bed = Math.floor(input.hoverPlot / COLS);
  const col = input.hoverPlot % COLS;
  const x = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
  const y = GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY);
  const label = plot.weed ? 'Weed — shovel it out!' : isReady(plot) ? `${CROPS[plot.crop].name} — RIPE! Harvest for ${sellValue(plot.crop, world.day)}c` : `${CROPS[plot.crop].name} — ${plot.growth}/${plot.need} days • soil ${plot.moist > 0 ? 'moist 💧' : 'dry'}`;
  ctx.font = `bold 12px ${FONT}`;
  const w = Math.min(420, ctx.measureText(label).width + 20);
  const tipX = Math.max(8, Math.min(x, VIEW.width - w - 8));
  // Top-row plots get the tip in the gap below the garden so it never
  // covers the top bar or the bed beneath.
  const tipY = bed === 0 ? 608 : y - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  roundRect(ctx, tipX, tipY, w, 24, 6);
  ctx.fill();
  text(ctx, label, tipX + 10, tipY + 12, 12, '#ffffff', 'left', false);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '🌻 SUNNYPATCH GARDEN', VIEW.width / 2, 190, 52, '#ffd23e', 'center');
  text(ctx, 'A four-season gardening game', VIEW.width / 2, 240, 22, '#ffffff', 'center', false);
  const lines = [
    'Plant seeds in the beds — each crop grows on its own schedule.',
    'Water the soil: moist soil carries growth into the next day.',
    'Harvest ripe crops, sell them for coins, buy more seeds.',
    'Every crop loves one season and hates another — plant with the calendar.',
    'Weeds steal growth. Shovel them out. Reach 500 coins by the Harvest Festival!',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 300 + i * 30, 17, '#e8f5e8', 'center', false));
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, TITLE_START.x, TITLE_START.y, TITLE_START.w, TITLE_START.h, 12);
  ctx.fill();
  text(ctx, '▶  START GARDENING', TITLE_START.x + TITLE_START.w / 2, TITLE_START.y + 33, 22, '#2c4a2e', 'center');
  text(ctx, 'Mouse + keyboard (1-4, Q, E, R, Space) • M mute', VIEW.width / 2, 660, 13, 'rgba(255,255,255,0.8)', 'center', false);
}

function drawSummary(ctx, summary) {
  ctx.fillStyle = 'rgba(20,40,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 390, 180, 500, 360, 16);
  ctx.fill();
  text(ctx, summary.festival ? '🎉 HARVEST FESTIVAL!' : summary.seasonChanged ? `🍂 ${summary.season} has arrived!` : `🌙 Day ${summary.day - 1} ends`, 640, 230, 28, '#2c4a2e', 'center');
  const lines = [
    `${summary.grew} crops grew a stage`,
    `${summary.ripened} crops ripened — ready to pick!`,
    `${summary.weeds} new weeds sprouted`,
    summary.coins > 0 ? `You earned ${summary.coins} coins today` : 'No coins earned today — harvest something ripe!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 34, 17, '#4a6b4a', 'center', false));
  ctx.fillStyle = '#e2543e';
  roundRect(ctx, SUMMARY_OK.x, SUMMARY_OK.y, SUMMARY_OK.w, SUMMARY_OK.h, 12);
  ctx.fill();
  text(ctx, summary.festival ? 'SEE MY FESTIVAL →' : 'CONTINUE →', SUMMARY_OK.x + SUMMARY_OK.w / 2, SUMMARY_OK.y + 33, 20, '#ffffff', 'center');
}

function drawFestival(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,20,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 340, 120, 600, 480, 16);
  ctx.fill();
  text(ctx, '🎉 HARVEST FESTIVAL 🎉', 640, 180, 36, '#e2543e', 'center');
  const grade = world.festivalGrade;
  text(ctx, `${'★'.repeat(grade.stars)}${'☆'.repeat(3 - grade.stars)}`, 640, 230, 30, '#f2c14e', 'center');
  text(ctx, grade.title, 640, 272, 26, '#2c4a2e', 'center');
  const lines = [
    `Final coins: ${world.coins}  (goal was ${GOAL_COINS})`,
    `Crops planted: ${world.totalPlanted}`,
    `Crops harvested: ${world.totalHarvested}`,
    `Radish ${world.harvest.radish} • Carrot ${world.harvest.carrot} • Tomato ${world.harvest.tomato} • Pumpkin ${world.harvest.pumpkin}`,
    `Weeds cleared: ${world.weedsCleared}`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 330 + i * 34, 18, '#4a6b4a', 'center', false));
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, FESTIVAL_AGAIN.x, FESTIVAL_AGAIN.y, FESTIVAL_AGAIN.w, FESTIVAL_AGAIN.h, 12);
  ctx.fill();
  text(ctx, '↻  PLAY AGAIN', FESTIVAL_AGAIN.x + FESTIVAL_AGAIN.w / 2, FESTIVAL_AGAIN.y + 33, 20, '#ffffff', 'center');
}

export function render(ctx, world, input, screen, summary, dt) {
  updateParticles(dt);
  const season = seasonOf(world.day);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTopBar(ctx, world);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, input.hoverPlot === i);
  drawPond(ctx);
  drawGardener(ctx, input.tool, input.hoverPlot, world);
  drawToolbar(ctx, world, input);
  drawPanel(ctx, world);
  drawMessage(ctx, world);
  drawHoverTip(ctx, world, input);
  drawParticles(ctx);
  if (screen === 'title') drawTitle(ctx, world);
  else if (screen === 'summary' && summary) drawSummary(ctx, summary);
  else if (screen === 'festival') drawFestival(ctx, world);
}
