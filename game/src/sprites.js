// Pure canvas helpers. Callers own layout; missing fields draw as a generic stand.
import { COLORS, buildingById } from './config.js';

const FRAME = '#fff6e0';
const SIGN_BG = '#fffaf0';
const SIGN_INK = '#0f4744';
const GLASS_TOP = '#dff1f7';
const GLASS_BOT = '#b9dfe9';
const PIP_FILL = '#f2c14e';
const PIP_EDGE = '#b98f22';

function num(v, d) { return Number.isFinite(v) ? v : d; }

function shade(hex, t) {
  const h = String(hex || '').replace('#', '');
  if (h.length < 6) return t < 0 ? '#c8a37e' : '#fff8ec';
  const n = parseInt(h.slice(0, 6), 16);
  const mix = (c) => Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t);
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function star(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Tiny type glyph from primitives, centred on (cx, cy) inside roughly a 14px box. */
function typeGlyph(ctx, id, cx, cy) {
  ctx.save();
  ctx.fillStyle = PIP_FILL;
  ctx.strokeStyle = SIGN_INK;
  ctx.lineWidth = 1;
  if (id === 'lemonade') {
    ctx.beginPath(); ctx.arc(cx, cy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.tree;
    ctx.beginPath(); ctx.ellipse(cx - 2, cy - 5, 3, 1.4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 2, cy - 5, 3, 1.4, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'bakery') {
    ctx.fillStyle = '#c4784a';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 5, cy + 1.5, 4.5, Math.PI, 0);
      ctx.fill();
    }
  } else if (id === 'dessert') {
    ctx.fillStyle = '#f6e27a';
    ctx.fillRect(cx - 5, cy - 1, 10, 5);
    ctx.fillStyle = '#f2a3c7';
    ctx.fillRect(cx - 5, cy - 4, 10, 3);
    ctx.strokeStyle = '#e07a2f';
    ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy - 8); ctx.stroke();
  } else if (id === 'arcade') {
    ctx.beginPath(); ctx.arc(cx, cy + 3, 4.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = SIGN_INK;
    ctx.beginPath(); ctx.moveTo(cx, cy + 3); ctx.lineTo(cx + 2, cy - 4); ctx.stroke();
    ctx.fillStyle = '#e25b4a';
    ctx.beginPath(); ctx.arc(cx + 2, cy - 5, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // coffee / rooftop espresso: mug + handle, steam for espresso
    ctx.fillStyle = SIGN_BG;
    ctx.strokeStyle = SIGN_INK;
    ctx.fillRect(cx - 5, cy - 2, 8, 7);
    ctx.strokeRect(cx - 5, cy - 2, 8, 7);
    ctx.beginPath(); ctx.arc(cx + 4.5, cy + 1.5, 2.5, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    if (id === 'rooftop') {
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy - 4); ctx.lineTo(cx - 1.5, cy - 7); ctx.lineTo(cx - 4.5, cy - 10);
      ctx.moveTo(cx + 2, cy - 4); ctx.lineTo(cx + 3.5, cy - 7); ctx.lineTo(cx + 0.5, cy - 10);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBuilding(ctx, x, y, w, h, building, opts) {
  const type = buildingById(building?.typeId) || {};
  const wall = type.color || '#e8b48a';
  const dark = shade(wall, -0.28);
  const dusk = Boolean(opts?.dusk);
  const bw = num(w, 120), bh = num(h, 90), bx = num(x, 0), by = num(y, 0);
  ctx.save();
  ctx.fillStyle = 'rgba(60,45,25,0.18)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + bh - 1, bw * 0.44, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Facade: vertical gradient, light top to darker bottom, plinth strip at the base.
  const g = ctx.createLinearGradient(bx, by, bx, by + bh);
  g.addColorStop(0, shade(wall, 0.24));
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(bx + 8, by + 12, bw - 16, bh - 12);
  ctx.fillStyle = shade(wall, -0.45);
  ctx.fillRect(bx + 8, by + bh - 3, bw - 16, 3);

  // 12px roof band with four tile marks.
  ctx.fillStyle = shade(type.roof || wall, -0.3);
  ctx.fillRect(bx + 2, by, bw - 4, 12);
  ctx.fillStyle = shade(type.roof || wall, -0.12);
  for (let i = 0; i < 4; i += 1) ctx.fillRect(bx + 8 + i * ((bw - 24) / 3) - 3, by + 3, 6, 5);

  // Sign plate above the awning.
  const signText = String(type.sign || 'SHOP').slice(0, 7);
  ctx.font = '800 13px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const signW = Math.max(56, ctx.measureText(signText).width + 22);
  const signY = by + 15;
  ctx.fillStyle = SIGN_BG;
  roundRect(ctx, bx + bw / 2 - signW / 2, signY, signW, 17, 5);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = SIGN_INK;
  ctx.fillText(signText, bx + bw / 2, signY + 9);

  // Awning across the top third: 7 stripes, scalloped hem, thin shadow line.
  const awnX = bx + 10, awnW = bw - 20, awnY = by + 34, awnH = 18;
  const stripe = shade(wall, 0.3);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? dark : stripe;
    ctx.fillRect(awnX + i * (awnW / 7), awnY, awnW / 7 + 0.5, awnH - 5);
  }
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? dark : stripe;
    ctx.beginPath();
    ctx.arc(awnX + (i + 0.5) * (awnW / 7), awnY + awnH - 5, awnW / 14, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(40,30,20,0.18)';
  ctx.fillRect(awnX, awnY + awnH, awnW, 2);

  // Badge with the type glyph, pinned just under the sign.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(bx + bw / 2, signY + 26, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = SIGN_BG;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  typeGlyph(ctx, type.id, bx + bw / 2, signY + 26);

  // Two windows with cream frames and glass gradient; warm glow at dusk.
  for (const wx of [bx + 20, bx + bw - 46]) {
    if (dusk) {
      ctx.fillStyle = 'rgba(255,220,130,0.35)';
      roundRect(ctx, wx - 4, by + 62, 34, 38, 7);
      ctx.fill();
    }
    ctx.fillStyle = FRAME;
    roundRect(ctx, wx, by + 66, 26, 30, 4);
    ctx.fill();
    const gg = ctx.createLinearGradient(wx, by + 66, wx, by + 96);
    gg.addColorStop(0, dusk ? '#ffe9a8' : GLASS_TOP);
    gg.addColorStop(1, dusk ? '#f6c86a' : GLASS_BOT);
    ctx.fillStyle = gg;
    roundRect(ctx, wx + 2, by + 68, 22, 26, 3);
    ctx.fill();
    if (!dusk) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(wx + 5, by + 92); ctx.lineTo(wx + 13, by + 70); ctx.lineTo(wx + 17, by + 70);
      ctx.lineTo(wx + 9, by + 92);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Door: rounded top, 2px frame, round handle.
  const dx = bx + bw / 2 - 13, dh = 40, dy = by + bh - 3 - dh;
  ctx.fillStyle = FRAME;
  roundRect(ctx, dx - 2, dy - 2, 30, dh + 2, 10);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(dx, dy + dh);
  ctx.lineTo(dx, dy + 12);
  ctx.arcTo(dx, dy, dx + 13, dy, 12);
  ctx.arcTo(dx + 26, dy, dx + 26, dy + 12, 12);
  ctx.lineTo(dx + 26, dy + dh);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(wall, 0.4);
  ctx.beginPath(); ctx.arc(dx + 20, dy + dh / 2, 1.8, 0, Math.PI * 2); ctx.fill();

  // Level pips: 1-3 stars bottom-left.
  const level = Math.max(1, Math.min(3, num(building?.level, 1)));
  for (let i = 0; i < level; i += 1) {
    star(ctx, bx + 18 + i * 13, by + bh - 11, 5);
    ctx.fillStyle = PIP_FILL;
    ctx.fill();
    ctx.strokeStyle = PIP_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function person(ctx, p, timeMs, staff) {
  const x = num(p.x, 0), y = num(p.y, 0);
  const swing = staff ? 0 : Math.sin(num(p.walkPhase, (timeMs || 0) / 180)) * 4;
  const bob = staff ? Math.sin((timeMs || 0) / 280 + num(p.hue, 0)) : Math.sin(num(p.walkPhase, 0) * 2) * 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(40,28,18,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.color || '#3aa89a';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, 8); ctx.lineTo(-3 + swing * 0.5, 14 + swing);
  ctx.moveTo(3, 8); ctx.lineTo(3 - swing * 0.5, 14 - swing);
  ctx.stroke();
  ctx.fillStyle = p.color || '#3aa89a';
  roundRect(ctx, -8, -7, 16, 18, 5);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -2); ctx.lineTo(-12, 1 - swing);
  ctx.moveTo(8, -2); ctx.lineTo(12, 1 + swing);
  ctx.stroke();
  if (staff) {
    ctx.fillStyle = COLORS.cream;
    ctx.fillRect(-6, -4, 12, 13);
  }
  const skin = staff ? (COLORS.skin[num(p.hue, 0) % COLORS.skin.length] || '#e0a67a') : (p.skin || '#e0a67a');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair || '#2c241c';
  ctx.beginPath();
  if (p.shape === 1) { ctx.arc(0, -13, 6.5, Math.PI * 1.1, Math.PI * 1.9); }
  else if (p.shape === 2) { ctx.arc(0, -11, 6.5, Math.PI, Math.PI * 2); }
  else { ctx.arc(0, -13, 6.5, Math.PI, Math.PI * 2); }
  ctx.fill();
  if (staff) {
    ctx.fillStyle = COLORS.teal;
    ctx.beginPath();
    ctx.arc(0, -17, 6.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6.5, -17.5, 13, 2);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(-2.2, -13, 1, 0, Math.PI * 2);
  ctx.arc(2.2, -13, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (num(p.mood, 0.6) > 0.55) ctx.arc(0, -11.5, 3, 0.25, Math.PI - 0.25);
  else { ctx.moveTo(-2.5, -9.5); ctx.lineTo(2.5, -9.5); }
  ctx.stroke();
  if (staff) {
    ctx.fillStyle = '#c4784a';
    ctx.fillRect(10, -4, 6, 3);
  }
  ctx.restore();
}

export function drawCustomer(ctx, customer, timeMs) {
  const c = customer || {};
  person(ctx, c, timeMs, false);
  const phase = c.phase;
  if (phase === 'queuing') {
    const p = Math.max(0, Math.min(1, num(c.patience, 11) / (num(c.patienceMax, 16) || 16)));
    ctx.save();
    ctx.translate(num(c.x, 0), num(c.y, 0));
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -26, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PIP_FILL;
    ctx.beginPath();
    ctx.arc(0, -26, 7, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (phase === 'ordering') {
    const x = num(c.x, 0), y = num(c.y, 0);
    ctx.save();
    ctx.translate(x + 14, y - 26);
    ctx.fillStyle = SIGN_BG;
    roundRect(ctx, -7, -7, 14, 12, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 4); ctx.lineTo(-10, 9); ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SIGN_INK;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(i * 4, -1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawStaff(ctx, staff, timeMs) {
  person(ctx, staff || {}, timeMs, true);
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
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.cream;
      ctx.strokeText(String(p.text ?? ''), x, y);
      ctx.fillStyle = p.good === false ? '#d04545' : '#2f7d46';
      ctx.fillText(String(p.text ?? ''), x, y);
    } else {
      ctx.fillStyle = PIP_FILL;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PIP_EDGE;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(x - 1.6, y - 1.6, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
