// Sunnypatch Garden — every tunable number lives here, so the design
// (crop schedules, season affinities, prices, layout) reads in one place.
export const VIEW = { width: 1280, height: 800 };

export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const GOAL_COINS = 500;
export const START_COINS = 40;
export const CAN_CAPACITY = 10;
export const BEDS = 4;
export const COLS = 6;

// Garden beds: 4 rows of 6 plots, drawn left of the side panel.
export const GARDEN = { x: 176, y: 96, plotW: 128, plotH: 118, gapX: 10, gapY: 12 };
export const POND = { x: 176, y: 636, w: 220, h: 76 };

export const CROPS = {
  radish: {
    id: 'radish', name: 'Ruby Radish', short: 'Radish',
    price: 3, sell: 5, days: 2,
    best: 'spring', worst: 'winter',
    fruit: '#e2543e', leaf: '#3f9e4d', seed: '#f2c14e',
    blurb: 'Fast cash, loves spring.',
  },
  carrot: {
    id: 'carrot', name: 'Golden Carrot', short: 'Carrot',
    price: 4, sell: 8, days: 3,
    best: 'autumn', worst: 'winter',
    fruit: '#f08a1d', leaf: '#4da34d', seed: '#f2c14e',
    blurb: 'Steady, sweetest in autumn.',
  },
  tomato: {
    id: 'tomato', name: 'Sun Tomato', short: 'Tomato',
    price: 6, sell: 14, days: 4,
    best: 'summer', worst: 'winter',
    fruit: '#e83a2f', leaf: '#2f7d32', seed: '#f2c14e',
    blurb: 'Thirsty, pays best in summer.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin',
    price: 10, sell: 26, days: 6,
    best: 'autumn', worst: 'spring',
    fruit: '#f5a623', leaf: '#2e7d32', seed: '#f2c14e',
    blurb: 'Slow giant, autumn’s prize.',
  },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe8ff', grass: '#7cc35a', soil: '#7a5230', accent: '#ff8fb3', leaf: '#5da244' },
  { id: 'summer', name: 'Summer', sky: '#a5dcff', grass: '#6db84e', soil: '#8a5f36', accent: '#ffd23e', leaf: '#4c8f3a' },
  { id: 'autumn', name: 'Autumn', sky: '#ffd9a0', grass: '#c9a13f', soil: '#6f4a28', accent: '#ff7a2f', leaf: '#b5762a' },
  { id: 'winter', name: 'Winter', sky: '#dfe9f5', grass: '#a8b8a0', soil: '#5d4630', accent: '#7fb3e8', leaf: '#7d8f7a' },
];

export const START_SEEDS = { radish: 4, carrot: 3, tomato: 2, pumpkin: 1 };

// Growth stages a crop passes through; the last one is ready to harvest.
export const STAGES = ['seed', 'sprout', 'growing', 'ready'];
