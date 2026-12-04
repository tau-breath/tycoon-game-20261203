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
  let inspectorBody = null, logNode = null, toastNode = null, toastTimer = 0, statusNode = null;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
    logNode = log;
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
      if (logNode) {
        const entries = (s.log || []).slice(-6).reverse().map((e) => (typeof e === 'string' ? { text: e } : e));
        const key = entries.map((e) => e?.text ?? '').join('\u0001');
        if (sig.log !== key) {
          sig.log = key;
          // Rebuild from scratch: exactly one heading, then the rows (newest first).
          logNode.textContent = '';
          logNode.append(el('div', 'log-head', 'STREET WIRE'));
          entries.forEach((e) => {
            const row = el('div', 'log-row');
            row.append(el('i'), el('span', null, e?.text ?? ''));
            logNode.append(row);
          });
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
  // Overlays carry every style inline (cssText) so no .card / palette rule in
  // style.css can leak in and collapse their layout.
  const styled = (tag, css, text) => { const n = el(tag, null, text); if (css) n.style.cssText = css; return n; };
  const rowPair = (label, value) => {
    const row = styled('div', 'display:flex;justify-content:space-between;gap:20px;padding:7px 2px;border-bottom:1px dashed #e6dcc6');
    row.append(el('span', null, label), styled('b', 'font-weight:800;font-variant-numeric:tabular-nums', value));
    return row;
  };

  function showTitle() {
    const root = document.getElementById('title');
    if (!root) return;
    root.style.cssText = 'position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 100% at 50% 0%, rgba(11,53,51,.62), rgba(11,53,51,.92))';
    const card = styled('div', 'display:flex;flex-direction:column;align-items:center;gap:14px;padding:36px 48px;background:rgba(255,250,240,.94);border-radius:24px;box-shadow:0 30px 70px rgba(0,0,0,.35);border:3px solid rgba(242,193,78,.7)');
    const play = styled('button', 'margin-top:6px;padding:16px 64px;font:800 22px/1 inherit;letter-spacing:.04em;border-radius:16px;border:3px solid #c99a1e;background:linear-gradient(#f7d06a,#f2c14e);color:#0f4744;box-shadow:0 8px 0 #b8860b;cursor:pointer', 'Play');
    play.type = 'button';
    play.addEventListener('click', () => actions.start?.());
    card.append(
      styled('h1', 'margin:0;font:900 76px/1 -apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.08em;color:#0f4744', 'LEMON LANE'),
      styled('p', 'margin:0;font:600 20px/1.3 inherit;color:#b07a12', 'From one lemonade stand to a café empire'),
      styled('p', 'margin:0;font:400 14px/1.4 inherit;color:#5a6f6d', 'Click a card, then a slot to build · Space to pause · 1-6 to build · R for the report'),
      play,
    );
    root.replaceChildren(card);
    root.hidden = false;
  }

  function hideTitle() {
    const root = document.getElementById('title');
    if (!root) return;
    root.hidden = true; root.style.display = 'none'; root.textContent = '';
  }

  function showReport(s) {
    const root = document.getElementById('report');
    if (!root || !s) return;
    root.style.cssText = 'position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(10,40,38,.55)';
    const card = styled('div', 'position:relative;width:620px;background:#fffaf0;border-radius:20px;padding:26px 30px;box-shadow:0 30px 70px rgba(0,0,0,.4);color:#0f4744;font:400 15px/1.4 inherit');
    card.append(styled('h2', 'margin:0 0 14px;font:900 28px/1.2 inherit;color:#0f4744', s.won ? 'Café Empire!' : `Day ${s.day} closed`));
    const last = (s.history || [])[s.history.length - 1] || {};
    [
      ['Revenue', money(last.revenue)], ['Ingredients', money(-(last.ingredients || 0))],
      ['Wages', money(-(last.wages || 0))], ['Tips', money(last.tips)],
      ['Net profit', money(last.net)], ['Customers served', String(last.served ?? 0)],
      ['Walked out', String(last.walked ?? 0)],
      ['Satisfaction', `${((last.satisfaction || 0) * 5).toFixed(1)} / 5`],
    ].forEach(([label, value]) => {
      const row = rowPair(label, value);
      if (label === 'Net profit') {
        const net = last.net || 0;
        row.lastChild.textContent = `${net > 0 ? '+' : ''}${money(net)}`;
        row.lastChild.style.color = net < 0 ? '#b3402f' : '#1f7a4d';
      }
      card.append(row);
    });
    const chart = styled('div', 'display:flex;align-items:flex-end;gap:10px;height:110px;margin:18px 2px 26px');
    const entries = s.history || [];
    const maxNet = Math.max(1, ...entries.map((e) => e.net || 0));
    entries.forEach((entry, i) => {
      const bar = styled('div', `flex:1;min-height:6px;border-radius:6px 6px 3px 3px;background:linear-gradient(#f2c14e,#dfa72c);position:relative;height:${Math.max(6, ((entry.net || 0) / maxNet) * 100)}%`);
      bar.append(styled('small', 'position:absolute;left:0;right:0;bottom:-19px;text-align:center;font:400 12px/1 inherit;color:#5a6f6d', `D${entry.day ?? i + 1}`));
      chart.append(bar);
    });
    const next = styled('button', 'width:100%;height:48px;border-radius:12px;border:3px solid #c99a1e;background:linear-gradient(#f7d06a,#f2c14e);color:#0f4744;font:800 17px/1 inherit;cursor:pointer', s.won ? 'Play on' : 'Next day');
    next.type = 'button';
    next.addEventListener('click', () => (s.won ? actions.start?.() : actions.nextDay?.()));
    card.append(chart, next);
    root.replaceChildren(styled('div', 'position:absolute;inset:0'), card);
    root.hidden = false;
  }

  function hideReport() {
    const root = document.getElementById('report');
    if (!root) return;
    root.hidden = true; root.style.display = 'none'; root.textContent = '';
  }

  return {
    el: null,
    get selectedType() { return selectedType; }, set selectedType(v) { selectedType = v; },
    get ghost() { return ghost; }, get panelOpen() { return panelOpen; },
    mount, sync, showReport, showTitle, hideTitle, hideReport, toast, setGhost,
  };
}
