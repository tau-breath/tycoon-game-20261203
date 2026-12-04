import { BUILDINGS, CLOCK, SLOTS, SPEEDS, START, TICKS_PER_SECOND, VIEW, slotRects } from './config.js';
import { buildAt, createState, finishDay, hireStaff, nextDay, sellAt, startDay, unlockNext, upgradeAt } from './state.js';
import { createCustomerField } from './customers.js';
import { drawScene } from './render.js';
import { createUi } from './ui.js';
import { applyShot } from './shots.js';

const TICK = 1 / TICKS_PER_SECOND;
const params = new URLSearchParams(window.location.search);
const seedNum = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedNum) ? seedNum : Date.now();

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

// config.js keeps startUnlocked on SLOTS but state.js reads START.startUnlocked;
// backfill so createState doesn't produce an undefined unlock count.
START.startUnlocked ??= SLOTS.startUnlocked;
const state = createState(seed);
const field = createCustomerField(state, state.rng);
const rects = slotRects();

let actx = null;
function wake() {
  if (state.audioReady) return;
  state.audioReady = true;
  try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); } catch { state.audioReady = false; }
}
function blip(freq, dur = 0.12, type = 'square') {
  if (state.muted || !state.audioReady || !actx) return;
  try {
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    const t = actx.currentTime;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(actx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* audio is best-effort */ }
}
window.addEventListener('pointerdown', wake);
window.addEventListener('keydown', wake);

let lastSpeed = 1;
const actions = {
  selectType(id) { state.selectedType = id; ui.selectedType = id; ui.setGhost(state.selectedSlot, id); },
  setSpeed(n) { if (SPEEDS.includes(n)) { if (n > 0) lastSpeed = n; state.speed = n; state.paused = n === 0; } },
  setPrice(p) { state.price = p; },
  build(slot, type) { const r = buildAt(state, slot, type); act(r); if (r && r.ok) blip(520); },
  upgrade(slot) { act(upgradeAt(state, slot)); },
  sell(slot) { act(sellAt(state, slot)); },
  unlock() { act(unlockNext(state)); },
  hire() { act(hireStaff(state)); },
  start() { ui.hideTitle(); startDay(state); state.phase = 'play'; },
  nextDay() { nextDay(state); ui.hideReport?.(); state.phase = 'play'; },
};

const ui = createUi(state, actions);

function act(r) { if (r && !r.ok) ui.toast(r.reason === 'money' ? 'Not enough money.' : 'Not possible right now.'); }

const onEvent = (event) => {
  if (!event) return;
  if (event.type === 'sale') { blip(660); return; }
  if (event.type === 'walkout') blip(420);
  else if (event.type === 'dayend') blip(300);
  if (event.text) ui.toast(event.text);
};

function tick() {
  state.hour += TICK * state.speed * ((CLOCK.closeHour - CLOCK.openHour) / CLOCK.daySeconds);
  if (state.hour >= CLOCK.closeHour) {
    state.hour = CLOCK.closeHour;
    finishDay(state);
    onEvent({ type: 'dayend' });
    ui.showReport(state);
    return;
  }
  field.update(state, TICK * state.speed, onEvent);
}

function slotAt(e) {
  const box = canvas.getBoundingClientRect();
  const x = (e.clientX - box.left) * (VIEW.width / box.width);
  const y = (e.clientY - box.top) * (VIEW.height / box.height);
  return rects.find((s) => x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height) ?? null;
}
canvas.addEventListener('pointermove', (e) => {
  const slot = slotAt(e);
  ui.setGhost(slot ? slot.index : null, ui.selectedType ?? state.selectedType);
});
canvas.addEventListener('pointerleave', () => ui.setGhost(null, null));
canvas.addEventListener('click', (e) => {
  const slot = slotAt(e);
  if (!slot) { state.selectedSlot = null; ui.setGhost(null, null); return; }
  const typeId = ui.selectedType ?? state.selectedType;
  if (typeId && (state.phase === 'play' || state.phase === 'report')) actions.build(slot.index, typeId);
  else state.selectedSlot = slot.index;
});

const panel = (id, hidden) => { const n = document.getElementById(id); if (n) n.hidden = hidden; };
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
  if (digit >= 0) { actions.selectType(BUILDINGS[digit].id); return; }
  if (e.key === ' ') { e.preventDefault(); actions.setSpeed(state.speed > 0 ? 0 : lastSpeed); return; }
  if (e.key === '-' || e.key === '=') {
    const i = SPEEDS.indexOf(state.speed);
    actions.setSpeed(SPEEDS[(i + (e.key === '=' ? 1 : -1) + SPEEDS.length) % SPEEDS.length]);
    return;
  }
  const key = e.key.toLowerCase();
  if (key === 'b') { const pal = document.getElementById('palette'); if (pal) pal.hidden = !pal.hidden; }
  else if (key === 'r') { if (state.phase === 'report') ui.showReport(state); }
  else if (e.key === 'Escape') {
    state.selectedSlot = null;
    state.selectedType = null;
    ui.setGhost(null, null);
    ['palette', 'inspector', 'report', 'help'].forEach((id) => panel(id, true));
  }
});

function letterbox() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', letterbox);
letterbox();
ui.mount();
window.__lemon = { state, ui, actions };

try {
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
  } catch { /* a frame mid-transition may see half-built state */ }
}

document.title = `Lemon Lane — Day ${state.day}`;
const scene = params.get('shot');
if (scene && applyShot(state, field, ui, params)) {
  if (scene !== 'title') ui.hideTitle?.();
  if (scene !== 'report') ui.hideReport?.();
  let painted = 0;
  ui.sync?.(state);
  requestAnimationFrame(function paint() {
    drawScene(ctx, state, field, ui, performance.now());
    ui.sync(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  });
} else {
  state.phase = 'title';
  requestAnimationFrame(frame);
  try { ui.showTitle(); } catch (err) { console.error('showTitle failed', err); }
}
} catch (err) { console.error('boot failed', err); }
