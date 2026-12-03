// Balance, definitions, and the plaza layout. Every number the simulation uses lives here.

export const TICKS_PER_SECOND = 20;
export const TICK = 1 / TICKS_PER_SECOND;

export const VIEW = { width: 1280, height: 720 };

/** Plaza drawing region. HUD and palette sit in the DOM, so the canvas is the whole frame. */
export const PLAZA = { x: 36, y: 92, width: 900, height: 548 };

export const SLOTS = {
  cols: 3,
  rows: 3,
  /** First three are free on day 1. Later slots unlock in this order. */
  unlockOrder: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  startUnlocked: 3,
  /** Cost to unlock the next locked slot. Index is how many are already unlocked (3..8). */
  unlockCost: { 3: 80, 4: 160, 5: 280, 6: 420, 7: 620, 8: 860 },
};

export const START = {
  money: 180,
  day: 1,
  reputation: 2.4,
  price: 1,
  unlocked: 3,
  winMoney: 8000,
  winDay: 12,
};

export const CLOCK = {
  openHour: 9,
  closeHour: 21,
  /** Real seconds for a full day at 1x. */
  daySeconds: 140,
};

export const SPEEDS = [0, 1, 2, 3];

/** Price slider, as a multiplier on each building's listed sale price. */
export const PRICE = { min: 0.6, max: 1.6, step: 0.05 };

export const REPUTATION = { min: 1, max: 5 };

export const BUILDINGS = [
  {
    id: 'lemonade',
    name: 'Lemonade Stand',
    cost: 60,
    income: 4,
    serveTime: 2.4,
    color: '#f0c14a',
    accent: '#e07a2f',
    roof: '#f6e27a',
    sign: 'LEMON',
    icon: 'stand',
  },
  {
    id: 'coffee',
    name: 'Coffee Cart',
    cost: 120,
    income: 6.5,
    serveTime: 2.8,
    color: '#c4784a',
    accent: '#6b3a28',
    roof: '#8d4e32',
    sign: 'COFFEE',
    icon: 'cart',
  },
  {
    id: 'bakery',
    name: 'Bakery',
    cost: 260,
    income: 11,
    serveTime: 3.4,
    color: '#e8b48a',
    accent: '#c45c4a',
    roof: '#d4785a',
    sign: 'BAKERY',
    icon: 'bakery',
  },
  {
    id: 'dessert',
    name: 'Dessert Bar',
    cost: 450,
    income: 16,
    serveTime: 3.6,
    color: '#f2a3c7',
    accent: '#c44b86',
    roof: '#e070a0',
    sign: 'SWEETS',
    icon: 'dessert',
  },
  {
    id: 'arcade',
    name: 'Arcade Corner',
    cost: 700,
    income: 22,
    serveTime: 4.2,
    color: '#7c6cf0',
    accent: '#3d2e8a',
    roof: '#4a3cb0',
    sign: 'ARCADE',
    icon: 'arcade',
  },
  {
    id: 'rooftop',
    name: 'Rooftop Espresso',
    cost: 1100,
    income: 34,
    serveTime: 3.2,
    color: '#2f9e8f',
    accent: '#145e56',
    roof: '#1d6e64',
    sign: 'ROOF',
    icon: 'rooftop',
  },
];

export const UPGRADE = {
  levels: 3,
  incomeMul: 1.5,
  /** Upgrade cost from level L to L+1 is building.cost * base * growth^(L-1). */
  costBase: 0.7,
  costGrowth: 1.65,
};

export const STAFF = {
  hireCost: 150,
  wage: 40,
  max: 4,
  /** Multiplier on serve time while a staff member is assigned to the building. */
  serveMul: 0.62,
  name: 'Barista',
};

export const ECONOMY = {
  /** Share of sale price spent on ingredients. */
  ingredientRate: 0.28,
  /** Chance a happy customer leaves a tip, and the tip as a share of the sale. */
  tipChance: 0.22,
  tipShare: 0.15,
  /** Walk-out if price multiplier is above this and a roll fails, scaled by how far over. */
  walkoutPrice: 1.15,
  /** Seconds in queue before a customer starts considering leaving. */
  patience: 11,
  patienceSpread: 5,
  /** Reputation drift per served customer and per walk-out, before the daily settle. */
  satGain: 0.012,
  satLoss: 0.035,
  /** How strongly today's mean satisfaction pulls reputation at day end. */
  dailyPull: 0.45,
};

export const WEATHER = [
  { id: 'sunny', name: 'Sunny', demand: 1.15, tint: '#ffe7a8' },
  { id: 'cloudy', name: 'Cloudy', demand: 1, tint: '#d5dde6' },
  { id: 'rain', name: 'Rain', demand: 0.72, tint: '#b7c4d4' },
];

/** Arrivals per real second at reputation 3, price 1, sunny, midday peak = 1. */
export const DEMAND = {
  baseRate: 0.42,
  /** Reputation multiplier: 1 star is thin, 5 stars is a queue. */
  reputationMul(stars) {
    return 0.55 + (stars - 1) * 0.28;
  },
  /** High prices thin the crowd; a bargain draws a few extra. */
  priceMul(price) {
    return Math.max(0.28, 1.35 - price * 0.55);
  },
  /**
   * Day-part curve, 0..1, keyed by hour 9..21.
   * Morning rush, lunch peak, afternoon lull, evening bump.
   */
  dayPart(hour) {
    const h = hour;
    if (h < 10) return 0.72;
    if (h < 11.5) return 1;
    if (h < 13) return 0.78;
    if (h < 14.5) return 1.05;
    if (h < 16.5) return 0.62;
    if (h < 18.5) return 0.84;
    if (h < 20) return 1;
    return 0.7;
  },
};

export const COLORS = {
  skyDawn: '#f6c9a0',
  skyDay: '#7ec8e3',
  skyDusk: '#f08a5d',
  skyNight: '#1d2a44',
  plaza: '#d7c4a3',
  cobble: '#c4ad88',
  cobbleDark: '#b39770',
  grass: '#7dae62',
  tree: '#3f8f4e',
  trunk: '#8a5a32',
  lamp: '#3d4a55',
  lampGlow: '#ffd27a',
  bunting: ['#e25b4a', '#f0c14a', '#3aa89a', '#7c6cf0', '#f2a3c7'],
  slot: '#8a7560',
  slotFill: 'rgba(255,248,236,0.35)',
  ink: '#2c241c',
  cream: '#fff8ec',
  teal: '#1f8a7b',
  coin: '#f0c14a',
  staffApron: '#1f8a7b',
  skin: ['#f3c7a6', '#e0a67a', '#c68642', '#8d5524', '#f6d7c3'],
  shirt: ['#e25b4a', '#3aa89a', '#7c6cf0', '#f0c14a', '#5aa7e0', '#e07a2f'],
  hair: ['#2c241c', '#6b3a28', '#c4a574', '#1a1a1a', '#a33b2b'],
};

export function buildingById(id) {
  return BUILDINGS.find((item) => item.id === id) ?? null;
}

export function upgradeCost(building, level) {
  if (level >= UPGRADE.levels) return 0;
  return Math.round(building.cost * UPGRADE.costBase * UPGRADE.costGrowth ** (level - 1));
}

export function salePrice(building, level, priceMul) {
  return building.income * UPGRADE.incomeMul ** (level - 1) * priceMul;
}

export function serveSeconds(building, staffed) {
  return building.serveTime * (staffed ? STAFF.serveMul : 1);
}

/** Slot rectangles inside the plaza, row-major, top row is the back of the plaza. */
export function slotRects() {
  const gapX = 28;
  const gapY = 22;
  const cols = SLOTS.cols;
  const rows = SLOTS.rows;
  const width = (PLAZA.width - gapX * (cols + 1)) / cols;
  const height = (PLAZA.height - gapY * (rows + 1) - 28) / rows;
  const rects = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      rects.push({
        index: row * cols + col,
        x: PLAZA.x + gapX + col * (width + gapX),
        y: PLAZA.y + gapY + 8 + row * (height + gapY),
        width,
        height,
      });
    }
  }
  return rects;
}

export function unlockCostFor(unlockedCount) {
  return SLOTS.unlockCost[unlockedCount] ?? 0;
}
