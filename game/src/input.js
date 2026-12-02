// Sunnypatch Garden — mouse + keyboard input. The canvas owns every click:
// plots take the selected tool, the pond refills the can, the side panel
// buys seeds and ends the day. Hover state drives tooltips and the can.
import { CROP_ORDER, GARDEN, POND } from './config.js';

export const TOOLS = ['radish', 'carrot', 'tomato', 'pumpkin', 'water', 'harvest', 'shovel'];
export const TOOL_KEYS = { 1: 'radish', 2: 'carrot', 3: 'tomato', 4: 'pumpkin', q: 'water', e: 'harvest', r: 'shovel' };

export function createInput() {
  return {
    tool: 'radish',
    mouse: { x: -1, y: -1, inside: false },
    hoverPlot: -1,
    hoverButton: null,
    clicked: null,
  };
}

/** Plot index under a canvas point, or -1. Plots are laid out bed by bed. */
export function plotAt(x, y) {
  for (let bed = 0; bed < 4; bed += 1) {
    for (let col = 0; col < 6; col += 1) {
      const px = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
      const py = GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY);
      if (x >= px && x < px + GARDEN.plotW && y >= py && y < py + GARDEN.plotH) {
        return bed * 6 + col;
      }
    }
  }
  return -1;
}

export function pondAt(x, y) {
  return x >= POND.x && x < POND.x + POND.w && y >= POND.y && y < POND.y + POND.h;
}

/** Translate a DOM mouse event to logical canvas coordinates (1280x800). */
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 800,
  };
}
