// Pure canvas helpers. Callers own layout; missing fields draw as a generic stand.
import { COLORS, buildingById } from './config.js';

const GLYPH = { lemonade: '\u{1F34B}', coffee: '☕', bakery: '\u{1F35E}', dessert: '\u{1F370}', arcade: '\u{1F579}', rooftop: '☕' };

function num(v, d) { return Number.isFinite(v) ? v : d; }

function lighten(hex, t) {
  const h = String(hex || '').replace('#', '');
  if (h.length < 6) return '#fff8ec';
  const n = parseInt(h.slice(0, 6), 16);
  const mix = (c) => Math.round(c + (255 - c) * t);
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

export function drawBuilding(ctx, x, y, w, h, building, opts) {
  const type = buildingById(building?.typeId) || {};
  const wall = type.color || '#e8b48a';
  const dusk = Boolean(opts?.dusk);
  const bw = num(w, 120), bh = num(h, 90), bx = num(x, 0), by = num(y, 0);
  ctx.save();
  ctx.fillStyle = 'rgba(60,40,20,0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + bh - 2, bw * 0.42, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  g.addColorStop(0, lighten(wall, 0.28));
  g.addColorStop(1, wall);
  ctx.fillStyle = g;
  ctx.fillRect(bx + 8, by + 22, bw - 16, bh - 28);
  ctx.fillStyle = type.roof || lighten(wall, 0.1);
  ctx.beginPath();
  ctx.moveTo(bx + 4, by + 28);
  ctx.lineTo(bx + bw / 2, by + 4);
  ctx.lineTo(bx + bw - 4, by + 28);
  ctx.closePath();
  ctx.fill();
  const stripe = lighten(type.accent || wall, 0.45);
  const aw = bw - 12;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 6, by + 26, aw, 14);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? stripe : (type.accent || '#c45c4a');
    ctx.fillRect(bx + 6 + i * (aw / 8), by + 26, aw / 8 + 0.5, 14);
  }
  ctx.restore();
  ctx.fillStyle = dusk ? 'rgba(255,210,120,0.95)' : '#d7eef8';
  ctx.fillRect(bx + 18, by + 48, 22, 18);
  ctx.fillRect(bx + bw - 40, by + 48, 22, 18);
  if (dusk) {
    ctx.fillStyle = 'rgba(255,200,90,0.35)';
    ctx.fillRect(bx + 14, by + 44, 30, 26);
    ctx.fillRect(bx + bw - 44, by + 44, 30, 26);
  }
  ctx.fillStyle = type.accent || '#6b3a28';
  ctx.fillRect(bx + bw / 2 - 10, by + bh - 46, 20, 28);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(bx + bw / 2 - 28, by + 42, 56, 16);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 13px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(type.sign || 'SHOP').slice(0, 6), bx + bw / 2, by + 50);
  ctx.font = '16px sans-serif';
  ctx.fillText(GLYPH[type.id] || '\u{1F3EA}', bx + bw - 22, by + 18);
  const level = Math.max(1, Math.min(5, num(building?.level, 1)));
  for (let i = 0; i < level; i += 1) {
    ctx.fillStyle = COLORS.coin;
    ctx.beginPath();
    ctx.arc(bx + 16 + i * 10, by + bh - 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCustomer(ctx, customer, timeMs) {
  const c = customer || {};
  const x = num(c.x, 0), y = num(c.y, 0);
  const phase = num(c.walkPhase, (timeMs || 0) / 180);
  const smile = num(c.mood, 0.6) > 0.4;
  ctx.save();
  ctx.translate(x, y + Math.sin(phase) * 2);
  ctx.fillStyle = 'rgba(40,28,18,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 10, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.color || '#3aa89a';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 2);
  ctx.lineTo(-12, 10 + Math.sin(phase) * 5);
  ctx.moveTo(8, 2);
  ctx.lineTo(12, 10 - Math.sin(phase) * 5);
  ctx.stroke();
  ctx.fillStyle = c.color || '#3aa89a';
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-9, -6, 18, 18, 6); ctx.fill(); }
  else ctx.fillRect(-9, -6, 18, 18);
  ctx.fillStyle = c.skin || '#e0a67a';
  ctx.beginPath();
  ctx.arc(0, -12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair || '#2c241c';
  if (c.shape === 1) ctx.fillRect(-8, -20, 16, 5);
  else { ctx.beginPath(); ctx.arc(0, -14, 7, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(-2.4, -13, 0.9, 0, Math.PI * 2);
  ctx.arc(2.4, -13, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (smile) ctx.arc(0, -11, 3, 0.2, Math.PI - 0.2);
  else { ctx.moveTo(-2.5, -9); ctx.lineTo(2.5, -9); }
  ctx.stroke();
  if (c.phase === 'queuing') {
    const p = Math.max(0, Math.min(1, num(c.patience, 11) / 16));
    ctx.strokeStyle = p > 0.35 ? '#3aaa6a' : '#d04545';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -26, 6, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }
  if (c.phase === 'ordering') {
    ctx.fillStyle = COLORS.cream;
    ctx.beginPath();
    ctx.arc(12, -24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u{1F4AC}', 12, -24);
  }
  ctx.restore();
}

export function drawStaff(ctx, staff, timeMs) {
  const s = staff || {};
  const bob = Math.sin((timeMs || 0) / 280 + num(s.hue, 0)) * 1.6;
  ctx.save();
  ctx.translate(num(s.x, 0), num(s.y, 0) + bob);
  ctx.fillStyle = COLORS.skin[num(s.hue, 0) % COLORS.skin.length] || '#e0a67a';
  ctx.beginPath();
  ctx.arc(0, -14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-7, -18, 14, 5);
  ctx.fillStyle = '#5aa7e0';
  ctx.fillRect(-8, -6, 16, 14);
  ctx.fillStyle = COLORS.staffApron;
  ctx.fillRect(-6, -4, 12, 12);
  ctx.strokeStyle = '#8a5a32';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(16, -8);
  ctx.stroke();
  ctx.fillStyle = '#c4784a';
  ctx.fillRect(14, -12, 10, 4);
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of particles || []) {
    if (!p) continue;
    const a = Math.max(0, Math.min(1, num(p.life, 0.5) / (num(p.max, 1) || 1)));
    const x = num(p.x, 0), y = num(p.y, 0);
    ctx.globalAlpha = a;
    if (p.text != null || p.kind === 'float') {
      ctx.font = '700 14px -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.shadowColor = 'rgba(40,28,18,0.35)';
      ctx.shadowOffsetY = 1;
      ctx.shadowBlur = 2;
      ctx.fillStyle = p.good === false ? '#d04545' : '#2f7d46';
      ctx.fillText(String(p.text ?? ''), x, y);
      ctx.shadowColor = 'transparent';
    } else {
      ctx.fillStyle = COLORS.coin;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.ink;
      ctx.font = '600 13px -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.fillText('$', x, y);
    }
  }
  ctx.restore();
}
