// Plaza state and the actions that change it. Drawing and DOM stay outside this file.

import {
  BUILDINGS,
  CLOCK,
  ECONOMY,
  REPUTATION,
  SLOTS,
  STAFF,
  START,
  UPGRADE,
  WEATHER,
  buildingById,
  salePrice,
  serveSeconds,
  unlockCostFor,
  upgradeCost,
} from './config.js';

export function createRng(seed) {
  let value = seed >>> 0;
  return function rng() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyBook() {
  return {
    revenue: 0,
    ingredients: 0,
    wages: 0,
    tips: 0,
    served: 0,
    walked: 0,
    satisfaction: 0,
    satisfactionCount: 0,
  };
}

export function createState(seed = 1) {
  return {
    seed,
    rng: createRng(seed),
    money: START.money,
    day: START.day,
    hour: CLOCK.openHour,
    reputation: START.reputation,
    price: START.price,
    unlocked: SLOTS.startUnlocked ?? START.startUnlocked ?? 3,
    weather: WEATHER[0],
    speed: 1,
    paused: false,
    phase: 'title',
    selectedType: null,
    selectedSlot: null,
    buildings: Array.from({ length: 9 }, () => null),
    staff: [],
    customers: [],
    particles: [],
    floats: [],
    log: [],
    book: emptyBook(),
    history: [],
    nextId: 1,
    won: false,
    endless: false,
    shake: 0,
    muted: true,
    audioReady: false,
  };
}

export function pushLog(state, text) {
  state.log.unshift({ id: state.nextId, text, day: state.day });
  state.nextId += 1;
  if (state.log.length > 14) state.log.length = 14;
}

export function rollWeather(state) {
  const roll = state.rng();
  const index = roll < 0.46 ? 0 : roll < 0.78 ? 1 : 2;
  state.weather = WEATHER[index];
}

export function startDay(state) {
  state.hour = CLOCK.openHour;
  state.phase = 'play';
  state.book = emptyBook();
  state.book.wages = state.staff.length * STAFF.wage;
  state.money -= state.book.wages;
  state.customers = [];
  rollWeather(state);
  if (state.staff.length > 0) {
    pushLog(state, `Paid $${state.book.wages} in wages. ${state.weather.name} morning on Lemon Lane.`);
  } else {
    pushLog(state, `${state.weather.name} morning. The lane is open.`);
  }
}

export function canAfford(state, cost) {
  return state.money + 1e-6 >= cost;
}

export function spend(state, cost) {
  state.money = Math.round((state.money - cost) * 100) / 100;
}

export function earn(state, amount) {
  state.money = Math.round((state.money + amount) * 100) / 100;
}

export function slotUnlocked(state, index) {
  return index < state.unlocked;
}

export function buildAt(state, index, typeId) {
  if (state.phase !== 'play' && state.phase !== 'report') return { ok: false, reason: 'closed' };
  if (!slotUnlocked(state, index)) return { ok: false, reason: 'locked' };
  if (state.buildings[index]) return { ok: false, reason: 'occupied' };
  const type = buildingById(typeId);
  if (!type) return { ok: false, reason: 'type' };
  if (!canAfford(state, type.cost)) return { ok: false, reason: 'money' };
  spend(state, type.cost);
  state.buildings[index] = {
    id: state.nextId,
    typeId: type.id,
    level: 1,
    queue: 0,
    serving: false,
    serveLeft: 0,
    staffId: null,
  };
  state.nextId += 1;
  state.selectedSlot = index;
  pushLog(state, `Opened a ${type.name} for $${type.cost}.`);
  return { ok: true };
}

export function upgradeAt(state, index) {
  const built = state.buildings[index];
  if (!built) return { ok: false, reason: 'empty' };
  if (built.level >= UPGRADE.levels) return { ok: false, reason: 'max' };
  const type = buildingById(built.typeId);
  const cost = upgradeCost(type, built.level);
  if (!canAfford(state, cost)) return { ok: false, reason: 'money' };
  spend(state, cost);
  built.level += 1;
  pushLog(state, `${type.name} is now level ${built.level} ($${cost}).`);
  return { ok: true, cost };
}

export function sellAt(state, index) {
  const built = state.buildings[index];
  if (!built) return { ok: false, reason: 'empty' };
  const type = buildingById(built.typeId);
  let sunk = type.cost;
  for (let level = 1; level < built.level; level += 1) sunk += upgradeCost(type, level);
  const refund = Math.round(sunk * 0.5);
  if (built.staffId != null) {
    const staff = state.staff.find((person) => person.id === built.staffId);
    if (staff) staff.slot = null;
    built.staffId = null;
  }
  earn(state, refund);
  state.buildings[index] = null;
  if (state.selectedSlot === index) state.selectedSlot = null;
  pushLog(state, `Sold the ${type.name} for $${refund}.`);
  return { ok: true, refund };
}

export function unlockNext(state) {
  if (state.unlocked >= 9) return { ok: false, reason: 'max' };
  const cost = unlockCostFor(state.unlocked);
  if (!canAfford(state, cost)) return { ok: false, reason: 'money' };
  spend(state, cost);
  state.unlocked += 1;
  pushLog(state, `Unlocked a new plot for $${cost}.`);
  return { ok: true, cost };
}

export function hireStaff(state) {
  if (state.staff.length >= STAFF.max) return { ok: false, reason: 'max' };
  if (!canAfford(state, STAFF.hireCost)) return { ok: false, reason: 'money' };
  spend(state, STAFF.hireCost);
  const person = {
    id: state.nextId,
    slot: null,
    hue: Math.floor(state.rng() * 6),
  };
  state.nextId += 1;
  state.staff.push(person);
  assignStaff(state);
  pushLog(state, `Hired a barista for $${STAFF.hireCost}.`);
  return { ok: true };
}

export function assignStaff(state) {
  const open = [];
  for (let index = 0; index < state.buildings.length; index += 1) {
    const built = state.buildings[index];
    if (built && built.staffId == null) open.push(index);
  }
  for (let index = 0; index < state.staff.length; index += 1) {
    const person = state.staff[index];
    if (person.slot != null && state.buildings[person.slot]?.staffId === person.id) continue;
    person.slot = null;
    const next = open.shift();
    if (next == null) continue;
    person.slot = next;
    state.buildings[next].staffId = person.id;
  }
}

export function listedPrice(state, built) {
  const type = buildingById(built.typeId);
  return salePrice(type, built.level, state.price);
}

export function buildingServeTime(state, built) {
  const type = buildingById(built.typeId);
  return serveSeconds(type, built.staffId != null);
}

export function recordSale(state, amount, tip, satisfaction) {
  const ingredients = amount * ECONOMY.ingredientRate;
  state.book.revenue += amount;
  state.book.ingredients += ingredients;
  state.book.tips += tip;
  state.book.served += 1;
  state.book.satisfaction += satisfaction;
  state.book.satisfactionCount += 1;
  earn(state, amount - ingredients + tip);
  state.reputation = clampRep(state.reputation + ECONOMY.satGain * (satisfaction - 0.45));
}

export function recordWalkout(state) {
  state.book.walked += 1;
  state.reputation = clampRep(state.reputation - ECONOMY.satLoss);
}

function clampRep(value) {
  return Math.min(REPUTATION.max, Math.max(REPUTATION.min, value));
}

export function meanSatisfaction(book) {
  if (book.satisfactionCount === 0) return 0.5;
  return book.satisfaction / book.satisfactionCount;
}

export function netProfit(book) {
  return book.revenue + book.tips - book.ingredients - book.wages;
}

export function finishDay(state) {
  const sat = meanSatisfaction(state.book);
  const target = 1 + sat * 4;
  state.reputation = clampRep(state.reputation + (target - state.reputation) * ECONOMY.dailyPull);
  const entry = {
    day: state.day,
    revenue: state.book.revenue,
    ingredients: state.book.ingredients,
    wages: state.book.wages,
    tips: state.book.tips,
    served: state.book.served,
    walked: state.book.walked,
    satisfaction: sat,
    net: netProfit(state.book),
    money: state.money,
    reputation: state.reputation,
  };
  state.history.push(entry);
  if (state.history.length > 7) state.history.shift();
  const wonNow = !state.won && state.day <= START.winDay && state.money + 1e-6 >= START.winMoney;
  if (wonNow) state.won = true;
  state.phase = wonNow ? 'win' : 'report';
  pushLog(
    state,
    `Day ${entry.day} closed. Net ${entry.net >= 0 ? '+' : ''}$${entry.net.toFixed(0)}. Served ${entry.served}.`,
  );
  return entry;
}

export function nextDay(state) {
  state.day += 1;
  startDay(state);
}

export function builtCount(state) {
  return state.buildings.filter(Boolean).length;
}

export function openBuildings(state) {
  const list = [];
  for (let index = 0; index < state.buildings.length; index += 1) {
    if (state.buildings[index]) list.push(index);
  }
  return list;
}

export { BUILDINGS, emptyBook };
