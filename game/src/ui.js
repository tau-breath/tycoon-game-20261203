// DOM chrome. Layout lives in CSS; this file only fills existing containers.
import { BUILDINGS, CLOCK, PRICE, REPUTATION, UPGRADE, buildingById, salePrice, upgradeCost } from './config.js';

const GLYPH = { sunny: '☀', cloudy: '☁', rain: '☂' };
const DOT = { Opened: '#1f8a7b', Sold: '#c45c4a', Hired: '#7c6cf0', Unlocked: '#e07a2f', Paid: '#5aa7e0' };

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const money = (n) => { const v = Number.isFinite(n) ? n : 0; return `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`; };
const clock = (hour) => { const h = Number.isFinite(hour) ? hour : CLOCK.openHour; return `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.min(59, Math.floor((h % 1) * 60))).padStart(2, '0')}`; };
function refundOf(type, level) { let sunk = type.cost; for (let lv = 1; lv < level; lv += 1) sunk += upgradeCost(type, lv); return Math.round(sunk * 0.5); }
function drawIcon(canvas, type) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = type.roof || type.color;
  ctx.beginPath(); ctx.moveTo(3, 12); ctx.lineTo(w / 2, 2); ctx.lineTo(w - 3, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = type.color; ctx.fillRect(5, 12, w - 10, h - 15);
  ctx.fillStyle = type.accent; ctx.fillRect(w / 2 - 3, h - 12, 6, 9);
}

export function createUi(state, actions) {
  let selectedType = state?.selectedType ?? null, ghost = null, panelOpen = false;
  const sig = {}, hud = {}, cards = [];
  let inspectorBody = null, logList = null, toastNode = null, toastTimer = 0, statusNode = null;

  function setGhost(slot, typeId) { ghost = slot == null || typeId == null ? null : { slot, typeId }; selectedType = typeId ?? selectedType; }

  function mount() {
    const hudRoot = document.getElementById('hud');
    const pal = document.getElementById('palette');
    const inspector = document.getElementById('inspector');
    const log = document.getElementById('log');
    toastNode = document.getElementById('toast');
    statusNode = document.getElementById('status');
    if (hudRoot && !hudRoot.childElementCount) {
      hud.day = el('span', 'hud-day');
      hud.clock = el('span', 'hud-clock');
      hud.money = el('span', 'hud-money');
      hud.stars = el('span', 'hud-stars');
      hud.weather = el('span', 'chip weather');
      const speeds = el('div', 'speeds');
      hud.speeds = [0, 1, 2, 3].map((n) => {
        const btn = el('button', 'speed', n === 0 ? '⏸' : `${n}x`);
        btn.type = 'button';
        btn.dataset.speed = String(n);
        btn.addEventListener('click', () => actions.setSpeed?.(n));
        speeds.append(btn);
        return btn;
      });
      const priceWrap = el('label', 'price');
      priceWrap.append(el('span', 'price-label', 'Menu price'));
      hud.price = el('input');
      hud.price.type = 'range';
      hud.price.min = String(PRICE.min * 100);
      hud.price.max = String(PRICE.max * 100);
      hud.price.step = String(PRICE.step * 100);
      hud.priceRead = el('span', 'price-read');
      hud.price.addEventListener('input', () => actions.setPrice?.(Number(hud.price.value) / 100));
      priceWrap.append(hud.price, hud.priceRead);
      hudRoot.append(hud.day, hud.clock, hud.money, hud.stars, hud.weather, speeds, priceWrap);
    }
    if (pal && !pal.childElementCount) {
      BUILDINGS.forEach((type, i) => {
        const card = el('button', 'card');
        card.type = 'button';
        card.dataset.type = type.id;
        const canvas = el('canvas', 'card-icon');
        canvas.width = 28; canvas.height = 28;
        drawIcon(canvas, type);
        card.append(canvas, el('span', 'card-name', type.name), el('span', 'card-cost', money(type.cost)), el('kbd', 'card-key', String(i + 1)));
        card.addEventListener('click', () => {
          selectedType = type.id;
          setGhost(state?.selectedSlot ?? null, type.id);
          cards.forEach((c) => c.classList.toggle('is-selected', c.dataset.type === selectedType));
        });
        cards.push(card);
        pal.append(card);
      });
    }
    if (inspector && !inspector.childElementCount) {
      inspector.hidden = true;
      inspectorBody = el('div', 'inspector-body');
      inspector.append(inspectorBody);
    }
    if (log && !log.childElementCount) {
      logList = el('ul', 'log-list');
      log.append(logList);
    }
    sync(state);
  }

  function sync(s) {
    if (!s) return;
    try {
      if (hud.day) {
        const next = `${s.day}|${clock(s.hour)}|${Math.round(s.money)}|${Math.round(s.reputation)}|${s.weather?.id}|${s.speed}|${s.paused}|${s.price}`;
        if (sig.hud !== next) {
          sig.hud = next;
          hud.day.textContent = `Day ${s.day ?? 1}`;
          hud.clock.textContent = clock(s.hour);
          hud.money.textContent = money(s.money);
          const filled = Math.round(Math.min(REPUTATION.max, Math.max(0, s.reputation || 0)));
          hud.stars.replaceChildren();
          for (let i = 1; i <= REPUTATION.max; i += 1) hud.stars.append(el('span', i <= filled ? 'star is-on' : 'star', i <= filled ? '★' : '☆'));
          hud.weather.textContent = `${GLYPH[s.weather?.id] || '☁'} ${s.weather?.name || 'Cloudy'}`;
          const active = s.paused || s.speed === 0 ? 0 : s.speed;
          hud.speeds.forEach((btn) => btn.classList.toggle('is-on', Number(btn.dataset.speed) === active));
          const pct = Math.round((s.price ?? 1) * 100);
          if (document.activeElement !== hud.price) hud.price.value = String(pct);
          hud.priceRead.textContent = `${pct}%`;
        }
      }
      const palKey = `${Math.floor(s.money)}|${selectedType}`;
      if (sig.pal !== palKey) {
        sig.pal = palKey;
        cards.forEach((card) => {
          const type = buildingById(card.dataset.type);
          card.classList.toggle('is-disabled', (s.money ?? 0) + 1e-6 < (type?.cost ?? Infinity));
          card.classList.toggle('is-selected', card.dataset.type === selectedType);
        });
      }
      const root = document.getElementById('inspector');
      if (root) {
        const slot = s.selectedSlot;
        const built = slot == null ? null : s.buildings?.[slot];
        const type = built ? buildingById(built.typeId) : null;
        panelOpen = Boolean(type);
        root.hidden = !panelOpen;
        if (panelOpen && inspectorBody) {
          const cost = built.level >= UPGRADE.levels ? 0 : upgradeCost(type, built.level);
          const served = built.served ?? 0;
          const key = `${slot}|${built.level}|${cost}|${served}|${s.price}|${Math.floor(s.money)}`;
          if (sig.ins !== key) {
            sig.ins = key;
            inspectorBody.replaceChildren(el('h2', 'ins-name', type.name));
            const pips = el('span', 'pips');
            for (let i = 1; i <= UPGRADE.levels; i += 1) pips.append(el('i', i <= built.level ? 'pip is-on' : 'pip'));
            const up = el('button', 'btn upgrade', built.level >= UPGRADE.levels ? 'Max level' : `Upgrade ${money(cost)}`);
            const sell = el('button', 'btn sell', `Sell +${money(refundOf(type, built.level))}`);
            up.type = 'button'; sell.type = 'button';
            up.disabled = built.level >= UPGRADE.levels || (s.money ?? 0) + 1e-6 < cost;
            up.addEventListener('click', () => actions.upgrade?.(slot));
            sell.addEventListener('click', () => actions.sell?.(slot));
            inspectorBody.append(pips, el('p', 'ins-price', `${money(salePrice(type, built.level, s.price ?? 1))} per sale`), el('p', 'ins-served', `${served} served today`), up, sell);
          }
        }
      }
      if (logList) {
        const entries = (s.log || []).slice(0, 6);
        const key = entries.map((e) => e.id).join(',');
        if (sig.log !== key) {
          sig.log = key;
          logList.replaceChildren();
          for (const entry of entries) {
            const li = el('li', 'log-item');
            const dot = el('i', 'dot');
            dot.style.background = DOT[String(entry.text || '').split(' ')[0]] || '#8a7560';
            li.append(dot, el('span', 'log-text', entry.text));
            logList.append(li);
          }
        }
      }
      if (statusNode) statusNode.textContent = `Day ${s.day ?? 1}, ${money(s.money)}`;
    } catch { /* missing nodes stay missing */ }
  }

  function toast(text) {
    if (!toastNode) return;
    toastNode.textContent = text; toastNode.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastNode?.classList.remove('is-on'), 2200);
  }
  return {
    el: null,
    get selectedType() { return selectedType; }, set selectedType(v) { selectedType = v; },
    get ghost() { return ghost; }, get panelOpen() { return panelOpen; },
    mount, sync, showReport() {}, showTitle() {}, hideTitle() {}, toast, setGhost,
  };
}
