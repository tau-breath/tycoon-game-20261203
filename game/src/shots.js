// Staged screenshot scenes behind ?shot=plot|title|busy. Each seeds a fresh state with the real
// helpers so the frame is a truthful moment of play, and the same seed always gives the same frame.
import { BUILDINGS, slotRects } from './config.js';
import { createRng, buildAt, hireStaff, pushLog } from './state.js';

const SKINS = ['#f2c9a0', '#d9a06b', '#a8683f'];
const HAIRS = ['#2e2620', '#6b4423', '#c9a24b', '#8a8f98'];
const CLOTHES = ['#c44b86', '#3d2e8a', '#2f9e8f', '#e07a2f'];

function person(state, slot, phase, k) {
  const rects = slotRects();
  const rect = rects[slot % rects.length];
  const rng = state.rng;
  const side = k % 2 === 0 ? -1 : 1;
  const queue = phase === 'queuing' || phase === 'ordering';
  const x = queue ? rect.x + rect.width / 2 + side * (14 + k * 9) : side < 0 ? 24 : 1256;
  const y = rect.y + rect.height - (queue ? 10 : 26) + (k % 3) * 7;
  const customer = {
    id: state.nextId++,
    x,
    y,
    side,
    targetSlot: slot,
    phase,
    patience: 0.6 + rng() * 0.4,
    mood: 0.5 + rng() * 0.5,
    color: CLOTHES[k % CLOTHES.length],
    skin: SKINS[k % SKINS.length],
    hair: HAIRS[(k * 2 + 1) % HAIRS.length],
    shape: k % 3,
    walkPhase: rng() * Math.PI * 2,
    bubble: null,
    serveLeft: 0,
  };
  state.customers.push(customer);
  return customer;
}

function seed(state, rng, money, day, unlocked) {
  state.money = money;
  state.day = day;
  state.unlocked = unlocked;
  state.rng = rng;
  return state;
}

export function applyShot(state, field, ui, params) {
  const rng = createRng(Number(params.get('seed')) || 6);
  const ids = BUILDINGS.map((b) => b.id);
  if (field === 'plot') {
    seed(state, rng, 340, 2, 6);
    buildAt(state, 0, ids[0]);
    buildAt(state, 1, ids[1]);
    state.money = 340;
    state.price = 1;
    state.phase = 'play';
    pushLog(state, 'Day 2 opens at the plaza.');
    pushLog(state, 'Lemonade first, coffee next door.');
    pushLog(state, 'Set a fair price and wait.');
    return;
  }
  if (field === 'title') {
    seed(state, rng, 5200, 5, 9);
    const mix = [ids[0], ids[1], ids[2], ids[3], ids[4], ids[5], ids[1]];
    mix.forEach((id, i) => buildAt(state, i, id));
    state.money = 5200;
    for (let k = 0; k < 6; k += 1) person(state, k % 4, 'queuing', k);
    person(state, 0, 'arriving', 6);
    person(state, 8, 'arriving', 7);
    state.phase = 'play';
    ui.showTitle();
    return;
  }
  seed(state, rng, 4300, 6, 9);
  for (let i = 0; i < 9; i += 1) buildAt(state, i, ids[i % ids.length]);
  state.money = 4300;
  for (let s = 0; s < 4; s += 1) hireStaff(state);
  for (let k = 0; k < 8; k += 1) person(state, k % 9, k % 3 === 0 ? 'ordering' : 'queuing', k);
  person(state, 0, 'arriving', 8);
  person(state, 8, 'arriving', 9);
  state.hour = 14.33;
  state.reputation = 4.2;
  state.price = 1.1;
  state.phase = 'play';
  pushLog(state, 'Lunch rush in full swing.');
  pushLog(state, 'All nine stands staffed.');
  pushLog(state, 'Reputation holding at 4.2.');
  pushLog(state, 'Dessert Bar queue is longest.');
  pushLog(state, 'Arcade corner drawing eyes.');
  pushLog(state, 'Keep the line moving.');
}
