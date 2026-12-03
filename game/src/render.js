// Static plaza and slot grid. Customers, buildings, and HUD are drawn elsewhere.
import { BUILDINGS, COLORS, PLAZA, VIEW, buildingById, slotRects, unlockCostFor } from './config.js';
import { drawBuilding, drawCustomer, drawParticles, drawStaff } from './sprites.js';

const FONT = '600 14px -apple-system, "Segoe UI", Roboto, sans-serif';
const RECTS = slotRects();
const CLOUDS = [[80, 48, 1], [360, 72, 0.72], [720, 40, 1.15], [1040, 68, 0.85]];
const PX = PLAZA.x, PY = PLAZA.y, PW = PLAZA.width, PH = PLAZA.height;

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
  const night = h < 7 || h >= 19.5, dusk = h >= 17 && h < 19.5, dawn = h >= 7 && h < 9;
  const g = ctx.createLinearGradient(0, 0, 0, PY + 36);
  g.addColorStop(0, night ? '#243556' : dawn ? '#ffd7b0' : dusk ? '#ffb089' : '#b9e4f5');
  g.addColorStop(1, night ? COLORS.skyNight : dawn ? COLORS.skyDawn : dusk ? COLORS.skyDusk : COLORS.skyDay);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const t = Math.max(0, Math.min(1, (h - 6) / 15));
  const ox = 180 + t * 920, oy = Math.max(46, 168 - Math.sin(t * Math.PI) * 110);
  ctx.beginPath();
  ctx.fillStyle = night ? '#f4f0e4' : 'rgba(255,236,170,0.85)';
  ctx.arc(ox, oy, night ? 16 : 28, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.beginPath(); ctx.fillStyle = COLORS.skyNight;
    ctx.arc(ox + 7, oy - 3, 13, 0, Math.PI * 2); ctx.fill();
  }
  const drift = ((timeMs || 0) / 80) % (VIEW.width + 220);
  ctx.fillStyle = night ? 'rgba(210,220,235,0.28)' : 'rgba(255,255,255,0.82)';
  for (const [cx, cy, s] of CLOUDS) {
    const x = ((cx + drift) % (VIEW.width + 200)) - 80;
    ctx.beginPath();
    ctx.ellipse(x, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 28 * s, cy + 4, 28 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  const base = PY + 8, peaks = [40, 78, 52, 96, 44, 70, 110, 58, 84, 48, 72, 100, 56];
  const step = VIEW.width / peaks.length;
  ctx.fillStyle = night ? '#162033' : dusk ? '#5d7288' : '#6f8ea3';
  ctx.beginPath();
  ctx.moveTo(0, base);
  for (let i = 0; i < peaks.length; i += 1) {
    ctx.lineTo(i * step, base - peaks[i]);
    ctx.lineTo((i + 0.72) * step, base - peaks[i]);
  }
  ctx.lineTo(VIEW.width, base); ctx.closePath(); ctx.fill();
  if (night || dusk) {
    ctx.fillStyle = 'rgba(255,214,140,0.85)';
    for (let i = 0; i < peaks.length; i += 2) {
      ctx.fillRect(i * step + 8, base - peaks[i] + 16, 5, 6);
      ctx.fillRect(i * step + 18, base - peaks[i] + 28, 5, 6);
    }
  }
  return night || dusk;
}

function drawGround(ctx) {
  const walkY = PY + PH - 18;
  ctx.fillStyle = '#cfc6ba'; ctx.fillRect(0, walkY, VIEW.width, VIEW.height - walkY);
  ctx.strokeStyle = '#a89a88';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, walkY + 6); ctx.lineTo(VIEW.width, walkY + 6);
  ctx.moveTo(0, walkY + 12); ctx.lineTo(VIEW.width, walkY + 12);
  ctx.stroke();
  ctx.fillStyle = COLORS.plaza; ctx.fillRect(PX, PY, PW, PH - 18);
  for (let n = 0; n < 266; n += 1) {
    const row = (n / 19) | 0, col = (n % 19) - 1;
    ctx.fillStyle = (row + col) % 3 === 0 ? COLORS.cobbleDark : COLORS.cobble;
    rr(ctx, PX + (row % 2 ? 18 : 0) + col * 52, PY + 10 + row * 36, 46, 28, 4); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(110,80,50,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PX + 90, PY + 40); ctx.lineTo(PX + 90, PY + PH - 30);
  ctx.moveTo(PX + 40, PY + 160); ctx.lineTo(PX + PW - 40, PY + 160);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,90,60,0.13)';
  ctx.beginPath();
  ctx.ellipse(PX + 140, PY + 220, 36, 14, 0.4, 0, Math.PI * 2);
  ctx.ellipse(PX + 640, PY + 380, 48, 16, -0.2, 0, Math.PI * 2); ctx.fill();
  const shade = ctx.createRadialGradient(640, 400, 180, 640, 400, 640);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(40,28,18,0.28)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function blob(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.arc(x - 16, y + 8, 18, 0, Math.PI * 2);
  ctx.arc(x + 16, y + 6, 18, 0, Math.PI * 2);
  ctx.fill();
}

function drawProps(ctx, glow) {
  ctx.fillStyle = COLORS.trunk;
  ctx.fillRect(PX + 22, PY + 470, 12, 46); ctx.fillRect(PX + PW - 34, PY + 478, 12, 46);
  ctx.fillStyle = COLORS.tree;
  blob(ctx, PX + 28, PY + 470); blob(ctx, PX + PW - 28, PY + 478);
  const lamps = [PX + 70, PX + PW / 2, PX + PW - 70];
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.lamp;
  for (let i = 0; i < 3; i += 1) {
    const x = lamps[i], y = i === 1 ? PY + 8 : PY + 24;
    ctx.beginPath(); ctx.moveTo(x, y + 70); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = glow ? 'rgba(255,210,122,0.28)' : 'rgba(0,0,0,0)';
    ctx.beginPath(); ctx.arc(x, y, glow ? 28 : 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glow ? COLORS.lampGlow : '#d9d2c6';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  }
  const by = PY - 18;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(PX, by); ctx.lineTo(PX + PW, by); ctx.stroke();
  for (let i = 0; i < 14; i += 1) {
    const x = PX + i * (PW / 14) + 6;
    ctx.fillStyle = COLORS.bunting[i % COLORS.bunting.length];
    ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + 16, by); ctx.lineTo(x + 8, by + 18); ctx.closePath(); ctx.fill();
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
    ctx.translate(cx, r.y + r.height - 4);
    ctx.scale(1, 0.35);
    ctx.fillStyle = 'rgba(60,40,20,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 0, r.width * 0.36, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.setLineDash(locked ? [] : [7, 6]);
    ctx.strokeStyle = locked ? 'rgba(90,70,50,0.55)' : COLORS.slot;
    ctx.fillStyle = COLORS.slotFill;
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.width, r.height, 12);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.ink;
    ctx.font = locked ? FONT : '600 28px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(locked ? '\u{1F512}' : '+', cx, r.y + r.height / 2 - 8);
    ctx.font = FONT;
    ctx.fillStyle = COLORS.cream;
    rr(ctx, cx - 28, r.y + r.height - 28, 56, 18, 8); ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(`$${locked ? nextCost : picked}`, cx, r.y + r.height - 19);
  }
  const ghost = ui?.ghost, slot = ghost && RECTS[ghost.slot], type = ghost && buildingById(ghost.typeId);
  if (!slot || !type) return;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = (state?.money ?? 0) + 1e-6 >= type.cost ? '#3aaa6a' : '#d04545';
  rr(ctx, slot.x + 18, slot.y + 28, slot.width - 36, slot.height - 40, 8); ctx.fill();
  ctx.fillStyle = type.roof;
  ctx.beginPath();
  ctx.moveTo(slot.x + 12, slot.y + 36);
  ctx.lineTo(slot.x + slot.width / 2, slot.y + 8);
  ctx.lineTo(slot.x + slot.width - 12, slot.y + 36);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, state, field, ui, timeMs) {
  const glow = drawSky(ctx, state?.hour ?? 12, timeMs);
  drawGround(ctx);
  drawProps(ctx, glow);
  drawSlots(ctx, state, ui);
  const rects = RECTS;
  const dusk = glow;
  for (let i = 0; i < (state?.buildings?.length ?? 0); i += 1) {
    const built = state.buildings[i];
    const r = rects[i];
    if (!built || !r) continue;
    drawBuilding(ctx, r.x, r.y, r.width, r.height, built, { dusk });
  }
  for (const person of field?.customers ?? state?.customers ?? []) drawCustomer(ctx, person, timeMs);
  for (const person of state?.staff ?? []) {
    const r = person?.slot != null ? rects[person.slot] : null;
    drawStaff(ctx, r ? { ...person, x: r.x + r.width - 22, y: r.y + r.height - 18 } : person, timeMs);
  }
  drawParticles(ctx, [...(field?.particles ?? state?.particles ?? []), ...(field?.floats ?? state?.floats ?? []).map((f) => ({ ...f, kind: 'float' }))]);
}
