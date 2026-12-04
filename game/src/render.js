// Sky, plaza ground and slot cards. Buildings, customers and staff come from sprites.js.
import { BUILDINGS, PLAZA, VIEW, buildingById, slotRects, unlockCostFor } from './config.js';
import { drawBuilding, drawCustomer, drawParticles, drawStaff } from './sprites.js';

const FONT = '600 15px -apple-system, "Segoe UI", Roboto, sans-serif';
const RECTS = slotRects();
const CLOUDS = [[90, 54, 1], [380, 82, 0.75], [740, 46, 1.1], [1060, 74, 0.85]];
const PX = PLAZA.x, PY = PLAZA.y, PW = PLAZA.width, PH = PLAZA.height;
const SKY = [
  { test: (h) => h >= 5 && h < 8, top: '#f8c49a', bot: '#dcecf5', tint: '#8b93a8', dawnDusk: true },
  { test: (h) => h >= 8 && h < 17, top: '#9fd3ea', bot: '#e8f4f6', tint: '#8fa7b8' },
  { test: (h) => h >= 17 && h < 20, top: '#f6b98a', bot: '#7d6a9c', tint: '#8a7d99', dawnDusk: true },
  { test: (h) => true, top: '#1b2a4a', bot: '#33456b', tint: '#3d4a66' },
];

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawSky(ctx, hour, timeMs) {
  const h = Number.isFinite(hour) ? hour : 12;
  const night = h >= 20 || h < 5;
  const sky = SKY.find((s) => s.test(h));
  const g = ctx.createLinearGradient(0, 0, 0, PY + 30);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const t = Math.max(0, Math.min(1, (h - 6) / 15));
  const ox = 140 + t * 1000, oy = Math.max(52, 190 - Math.sin(t * Math.PI) * 126);
  if (night) {
    const glow = ctx.createRadialGradient(ox, oy, 4, ox, oy, 54);
    glow.addColorStop(0, 'rgba(240,240,225,0.5)');
    glow.addColorStop(1, 'rgba(240,240,225,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ox, oy, 54, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#f2eedd';
    ctx.arc(ox, oy, 15, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.fillStyle = 'rgba(255,238,170,0.9)';
    ctx.arc(ox, oy, 26, 0, Math.PI * 2); ctx.fill();
  }
  const drift = ((timeMs || 0) / 70) % (VIEW.width + 240);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy, s] of CLOUDS) {
    const x = ((cx + drift) % (VIEW.width + 220)) - 90;
    ctx.beginPath();
    ctx.ellipse(x, cy, 44 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, cy + 5, 30 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 30 * s, cy + 6, 26 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const base = PY + 10;
  ctx.fillStyle = sky.tint;
  for (let i = 0; i < 9; i += 1) {
    const bw = 58 + ((i * 37) % 44), bh = 46 + ((i * 61) % 92);
    rr(ctx, i * (VIEW.width / 9) - 8, base - bh, bw, bh, 6); ctx.fill();
  }
  if (sky.dawnDusk) {
    ctx.fillStyle = 'rgba(255,216,140,0.9)';
    for (let i = 0; i < 8; i += 1) {
      const wx = i * (VIEW.width / 9) + 8 + ((i * 23) % 26);
      const wy = base - 30 - ((i * 41) % 54);
      ctx.fillRect(wx, wy, 4, 5);
    }
  }
  ctx.fillStyle = 'rgba(255,178,102,0.30)';
  ctx.fillRect(0, base - 6, VIEW.width, 10);
  return h >= 17 && h < 20;
}

function drawGround(ctx) {
  const g = ctx.createLinearGradient(0, PY, 0, PY + PH);
  g.addColorStop(0, '#f4e8ce');
  g.addColorStop(1, '#eadcc0');
  ctx.fillStyle = g;
  ctx.fillRect(PX, PY, PW, PH);
  ctx.save();
  ctx.beginPath(); ctx.rect(PX, PY, PW, PH); ctx.clip();
  ctx.strokeStyle = 'rgba(150,120,80,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = PY + 52; y < PY + PH; y += 52) {
    ctx.moveTo(PX, y + 0.5); ctx.lineTo(PX + PW, y + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150,120,80,0.05)';
  ctx.beginPath();
  for (let x = PX + 68; x < PX + PW; x += 68) {
    ctx.moveTo(x + 0.5, PY); ctx.lineTo(x + 0.5, PY + PH);
  }
  ctx.stroke();
  ctx.restore();
  const pool = ctx.createRadialGradient(VIEW.width / 2, PY - 40, 30, VIEW.width / 2, PY - 40, PW * 0.7);
  pool.addColorStop(0, 'rgba(255,250,225,0.55)');
  pool.addColorStop(1, 'rgba(255,250,225,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, VIEW.width, PY + PH);
  ctx.fillStyle = 'rgba(255,246,214,0.45)';
  ctx.fillRect(PX, PY, PW, 34);
  const walkY = PY + PH - 70;
  ctx.fillStyle = '#e7d7b6';
  ctx.fillRect(0, walkY, VIEW.width, 70);
  ctx.fillStyle = '#c2a97f';
  ctx.fillRect(0, walkY, VIEW.width, 5);
  ctx.fillStyle = 'rgba(255,250,235,0.55)';
  ctx.fillRect(0, walkY, VIEW.width, 2);
  ctx.strokeStyle = 'rgba(150,120,80,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 22; x < VIEW.width; x += 44) {
    ctx.moveTo(x + 0.5, walkY + 5); ctx.lineTo(x + 0.5, walkY + 70);
  }
  ctx.stroke();
  const shade = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 260, VIEW.width / 2, VIEW.height / 2, 720);
  shade.addColorStop(0, 'rgba(40,30,15,0)');
  shade.addColorStop(1, 'rgba(40,30,15,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawProps(ctx, dusk) {
  const spots = [[PX + 26, PY + 60], [PX + PW - 70, PY + 200], [PX + 26, PY + 380]];
  for (const [x, y] of spots) {
    ctx.fillStyle = '#b98a5a';
    rr(ctx, x, y, 26, 26, 6); ctx.fill();
    ctx.fillStyle = '#5c8a4e';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5c8a4e';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 13 + i * 8, y + 8, 9, Math.PI * 1.15, Math.PI * 1.95);
      ctx.stroke();
    }
  }
  const lamps = [PX + PW - 60, PX + 96];
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#3d4a55';
  for (const x of lamps) {
    const y = PY + 26;
    ctx.beginPath(); ctx.moveTo(x, y + 66); ctx.lineTo(x, y); ctx.stroke();
    if (dusk) {
      ctx.fillStyle = 'rgba(255,214,140,0.22)';
      ctx.beginPath(); ctx.ellipse(x, y + 40, 34, 52, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = dusk ? '#ffd27a' : '#e8e0d2';
    ctx.beginPath(); ctx.arc(x, y - 4, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function costPill(ctx, cx, y, label) {
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#c9b08a';
  ctx.lineWidth = 2;
  rr(ctx, cx - 32, y, 64, 22, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f4744';
  ctx.font = FONT;
  ctx.fillText(label, cx, y + 12);
}

function drawSlotShadows(ctx, state) {
  for (let i = 0; i < (state?.buildings?.length ?? 0); i += 1) {
    if (!state.buildings[i]) continue;
    const r = RECTS[i];
    if (!r) continue;
    const w = r.width * 0.8;
    ctx.fillStyle = 'rgba(90,70,40,0.16)';
    ctx.beginPath();
    ctx.ellipse(r.x + r.width / 2, r.y + r.height - 6, w / 2, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSlots(ctx, state, ui) {
  const unlocked = state?.unlocked ?? 0;
  const buildings = state?.buildings ?? [];
  const nextCost = unlockCostFor(unlocked);
  const picked = buildingById(ui?.selectedType)?.cost ?? BUILDINGS[0].cost;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < RECTS.length; i += 1) {
    if (buildings[i] || i > unlocked || (i === unlocked && !nextCost)) continue;
    const r = RECTS[i], locked = i >= unlocked, cx = r.x + r.width / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(255,251,240,0.92)';
    rr(ctx, r.x, r.y, r.width, r.height, 16);
    ctx.fill();
    ctx.restore();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = '#d8c39a';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.width, r.height, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#cbb083';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    if (locked) {
      const px = cx, py = r.y + r.height / 2 - 12;
      ctx.fillStyle = '#a08a62';
      rr(ctx, px - 13, py, 26, 20, 5); ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py - 2, 9, Math.PI, 0);
      ctx.stroke();
    } else {
      const py = r.y + r.height / 2 - 10;
      ctx.beginPath();
      ctx.moveTo(cx - 17, py); ctx.lineTo(cx + 17, py);
      ctx.moveTo(cx, py - 17); ctx.lineTo(cx, py + 17);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    costPill(ctx, cx, r.y + r.height - 30, `$${locked ? nextCost : picked}`);
  }
  const ghost = ui?.ghost, slot = ghost && RECTS[ghost.slot], type = ghost && buildingById(ghost.typeId);
  if (!slot || !type) return;
  const afford = (state?.money ?? 0) + 1e-6 >= type.cost;
  ctx.fillStyle = afford ? 'rgba(80,180,120,0.30)' : 'rgba(200,80,60,0.25)';
  ctx.strokeStyle = afford ? '#3fa36a' : '#c0503f';
  ctx.lineWidth = 3;
  rr(ctx, slot.x, slot.y, slot.width, slot.height, 16);
  ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.35;
  drawBuilding(ctx, slot.x, slot.y, slot.width, slot.height, { typeId: ghost.typeId }, { ghost: true, dusk: false });
  ctx.restore();
}

export function drawScene(ctx, state, field, ui, timeMs) {
  const dusk = drawSky(ctx, state?.hour ?? 12, timeMs);
  drawGround(ctx);
  drawSlotShadows(ctx, state);
  drawProps(ctx, dusk);
  drawSlots(ctx, state, ui);
  for (let i = 0; i < (state?.buildings?.length ?? 0); i += 1) {
    const built = state.buildings[i];
    const r = RECTS[i];
    if (!built || !r) continue;
    try { drawBuilding(ctx, r.x, r.y, r.width, r.height, built, { dusk }); } catch { /* skip this one */ }
  }
  for (const person of field?.customers ?? state?.customers ?? []) {
    try { drawCustomer(ctx, person, timeMs); } catch { /* skip this one */ }
  }
  for (const person of state?.staff ?? []) {
    const r = person?.slot != null ? RECTS[person.slot] : null;
    try { drawStaff(ctx, r ? { ...person, x: r.x + r.width - 22, y: r.y + r.height - 18 } : person, timeMs); } catch { /* skip this one */ }
  }
  try {
    drawParticles(ctx, [...(field?.particles ?? state?.particles ?? []), ...(field?.floats ?? state?.floats ?? []).map((f) => ({ ...f, kind: 'float' }))]);
  } catch { /* skip this one */ }
}
