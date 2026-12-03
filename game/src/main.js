import { CLOCK, SPEEDS, TICKS_PER_SECOND, VIEW, slotRects } from './config.js';
import { buildAt, createState, finishDay, hireStaff, nextDay, sellAt, unlockNext, upgradeAt } from './state.js';
import { createCustomerField } from './customers.js';
import { drawScene } from './render.js';
import { createUi } from './ui.js';
import { applyShot } from './shots.js';

const TICK = 1 / TICKS_PER_SECOND;
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Date.now();

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = createState(seed);
const field = createCustomerField(state, state.rng);
const rects = slotRects();

function fail(result) {
  if (result && !result.ok) ui.toast(result.reason === 'money' ? 'Not enough money.' : 'Not possible right now.');
}

const ui = createUi(state, {
  setSpeed(n) {
    if (SPEEDS.includes(n)) state.speed = n;
    state.paused = n === 0;
  },
  setPrice(p) {
    state.price = p;
  },
  build(slot, typeId) {
    if (state.phase !== 'play' && state.phase !== 'report') return;
    fail(buildAt(state, slot, typeId));
  },
  upgrade(slot) {
    fail(upgradeAt(state, slot));
  },
  sell(slot) {
    fail(sellAt(state, slot));
  },
  unlock() {
    fail(unlockNext(state));
  },
  hire() {
    fail(hireStaff(state));
  },
  next() {
    nextDay(state);
    ui.hideTitle();
  },
});
ui.mount();

function onEvent(event) {
  if (event && event.text) ui.toast(event.text);
}

function tick() {
  state.hour += TICK * state.speed * ((CLOCK.closeHour - CLOCK.openHour) / CLOCK.daySeconds);
  if (state.hour >= CLOCK.closeHour) {
    state.hour = CLOCK.closeHour;
    finishDay(state);
    ui.showReport(state);
    return;
  }
  field.update(state, TICK * state.speed, onEvent);
}

function letterbox() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', letterbox);
letterbox();

let accumulator = 0;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, 0.25);
  last = now;
  while (accumulator >= TICK) {
    accumulator -= TICK;
    if (state.phase === 'play' && state.speed > 0) tick();
  }
  try {
    drawScene(ctx, state, field, ui, now);
    ui.sync(state);
  } catch {
    // A frame mid-transition may see half-built state; skip painting it.
  }
}

document.title = `Lemon Lane — Day ${state.day}`;
const staged = params.get('shot') ? applyShot(state, field, ui, params) : false;
if (staged) {
  let painted = 0;
  requestAnimationFrame(function paint() {
    drawScene(ctx, state, field, ui, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  });
} else {
  state.phase = 'title';
  ui.showTitle();
  requestAnimationFrame(frame);
}
