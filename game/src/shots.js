// Staged screenshot scenes behind ?shot=plot|title|busy|report|night. Each seeds a fresh state with
// the real helpers so the frame is a truthful moment of play, and the same seed always gives the same frame.
import { BUILDINGS, slotRects } from './config.js';
import { createRng, buildAt, hireStaff, pushLog, startDay, finishDay, nextDay } from './state.js';

const SKINS = ['#f2c9a0', '#d9a06b', '#a8683f'];
const HAIRS = ['#2e2620', '#6b4423', '#c9a24b', '#8a8f98'];
const CLOTHES = ['#c44b86', '#3d2e8a', '#2f9e8f', '#e07a2f'];

function person(state, field, slot, phase, k) {
  const customers = field?.customers ?? state.customers;
  const rect = slotRects()[slot % 9];
  const side = k % 2 === 0 ? -1 : 1;
  const queue = phase === 'queuing' || phase === 'ordering';
  const x = queue ? rect.x + rect.width / 2 + side * (14 + k * 9) : side < 0 ? 24 : 1256;
  const y = rect.y + rect.height - (queue ? 10 : 26) + (k % 3) * 7;
  const customer = {
    id: state.nextId++, x, y, side, targetSlot: slot, phase,
    patience: 0.6 + state.rng() * 0.4, mood: 0.5 + state.rng() * 0.5,
    color: CLOTHES[k % CLOTHES.length], skin: SKINS[k % SKINS.length],
    hair: HAIRS[(k * 2 + 1) % HAIRS.length], shape: k % 3,
    walkPhase: state.rng() * Math.PI * 2, bubble: null, serveLeft: 0,
  };
  customers.push(customer);
  return customer;
}

const REPORT_DAYS = [
  { revenue: 420, wages: 40, tips: 24, served: 31, walked: 1, satisfaction: 0.64 },
  { revenue: 505, wages: 55, tips: 28, served: 34, walked: 0, satisfaction: 0.68 },
  { revenue: 468, wages: 70, tips: 30, served: 37, walked: 2, satisfaction: 0.62 },
  { revenue: 640, wages: 90, tips: 42, served: 44, walked: 1, satisfaction: 0.72 },
  { revenue: 715, wages: 120, tips: 48, served: 52, walked: 2, satisfaction: 0.78 },
  { revenue: 590, wages: 110, tips: 44, served: 46, walked: 3, satisfaction: 0.7 },
  { revenue: 880, wages: 160, tips: 55, served: 61, walked: 2, satisfaction: 0.85 },
];

export function applyShot(state, field, ui, params) {
  const rng = createRng(Number(params.get('seed')) || 6);
  const ids = BUILDINGS.map((b) => b.id);
  state.rng = rng;
  const scene = params.get('shot') || '';
  if (scene === 'plot') {
    state.day = 2; state.phase = 'play'; state.unlocked = 9; state.money = 999999;
    buildAt(state, 0, ids[0]);
    buildAt(state, 1, ids[1]);
    state.money = 340; state.price = 1; state.unlocked = 6;
    pushLog(state, 'Day 2 opens at the plaza.');
    pushLog(state, 'Lemonade first, coffee next door.');
    pushLog(state, 'Set a fair price and wait.');
    return true;
  }
  if (scene === 'title') {
    state.day = 5; state.unlocked = 9; state.phase = 'play'; state.money = 999999;
    [ids[0], ids[1], ids[2], ids[3], ids[4], ids[5], ids[1]].forEach((id, i) => buildAt(state, i, id));
    state.money = 5200;
    for (let k = 0; k < 6; k += 1) person(state, field, k % 4, 'queuing', k);
    person(state, field, 0, 'arriving', 6);
    person(state, field, 8, 'arriving', 7);
    ui.showTitle?.();
    state.phase = 'title';
    return true;
  }
  if (scene === 'report') {
    state.day = 1; state.phase = 'play'; state.unlocked = 9; state.money = 999999;
    for (let i = 0; i < 6; i += 1) buildAt(state, i, ids[i % ids.length]);
    state.money = 1240;
    state.history = [];
    let cash = state.money;
    for (const row of REPORT_DAYS) {
      startDay(state);
      state.book = { revenue: row.revenue, ingredients: Math.round(row.revenue * 0.3), wages: row.wages, tips: row.tips, served: row.served, walked: row.walked, satisfaction: row.satisfaction * 20, satisfactionCount: 20 };
      cash += row.revenue + row.tips - Math.round(row.revenue * 0.3) - row.wages;
      state.money = cash;
      finishDay(state);
      nextDay(state);
    }
    state.book = { revenue: 900, ingredients: 270, wages: 160, tips: 60, served: 66, walked: 1, satisfaction: 0.85 * 20, satisfactionCount: 20 };
    cash += 900 + 60 - 270 - 160;
    state.money = 3458;
    finishDay(state);
    ui.showReport?.(state);
    return true;
  }
  if (scene === 'night') {
    state.day = 9; state.unlocked = 9; state.phase = 'play'; state.money = 999999;
    for (let i = 0; i < 9; i += 1) buildAt(state, i, ids[i % ids.length]);
    [3, 1, 2, 1, 3, 2, 1, 2, 3].forEach((level, i) => { if (state.buildings[i]) state.buildings[i].level = level; });
    state.money = 8200;
    for (let k = 0; k < 5; k += 1) person(state, field, k % 9, 'queuing', k);
    state.hour = 19.65; state.reputation = 4.6; state.price = 1.05;
    pushLog(state, 'Evening bump on the lane.');
    pushLog(state, 'Rooftop Espresso is pulling lines.');
    pushLog(state, 'Arcade corner drawing eyes.');
    pushLog(state, 'Close out the day strong.');
    return true;
  }
  if (scene !== 'busy') return false;
  state.day = 6; state.unlocked = 9; state.phase = 'play'; state.money = 999999;
  for (let i = 0; i < 9; i += 1) buildAt(state, i, ids[i % ids.length]);
  for (let s = 0; s < 4; s += 1) hireStaff(state);
  state.money = 4300;
  for (let k = 0; k < 9; k += 1) person(state, field, k % 9, k % 3 === 0 ? 'ordering' : 'queuing', k);
  person(state, field, 0, 'arriving', 8);
  person(state, field, 8, 'arriving', 9);
  state.hour = 14.33; state.reputation = 4.2; state.price = 1.1;
  pushLog(state, 'Lunch rush in full swing.');
  pushLog(state, 'All nine stands staffed.');
  pushLog(state, 'Reputation holding at 4.2.');
  pushLog(state, 'Dessert Bar queue is longest.');
  pushLog(state, 'Arcade corner drawing eyes.');
  pushLog(state, 'Keep the line moving.');
  return true;
}
