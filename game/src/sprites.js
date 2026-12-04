// Pure canvas helpers. Callers own layout; missing fields draw as a generic stand.
import { COLORS, buildingById } from './config.js';

const CARD_BG = '#fffaf0', COUNTER_BG = '#fff3da', FRAME = '#fff6e0', SIGN_INK = '#0f4744';
const SIGN_BG = '#fffaf0';
const PIP_FILL = '#f2c14e', PIP_EDGE = '#b98f22';
const SHORT_NAMES = { lemonade: 'LEMON', coffee: 'JAVA', bakery: 'BREAD', dessert: 'CAKE', arcade: 'ARCADE', rooftop: 'ROOF' };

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
    const rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
}

/** Tiny type glyph from primitives, centred on (cx, cy) in roughly a 14px box. */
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
    for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.arc(cx + i * 5, cy + 1.5, 4.5, Math.PI, 0); ctx.fill(); }
  } else if (id === 'dessert') {
    ctx.fillStyle = '#f6e27a'; ctx.fillRect(cx - 5, cy - 1, 10, 5);
    ctx.fillStyle = '#f2a3c7'; ctx.fillRect(cx - 5, cy - 4, 10, 3);
    ctx.strokeStyle = '#e07a2f';
    ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy - 8); ctx.stroke();
  } else if (id === 'arcade') {
    ctx.beginPath(); ctx.arc(cx, cy + 3, 4.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, cy + 3); ctx.lineTo(cx + 2, cy - 4); ctx.stroke();
    ctx.fillStyle = '#e25b4a';
    ctx.beginPath(); ctx.arc(cx + 2, cy - 5, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // coffee / rooftop espresso: mug + handle, steam lines for espresso
    ctx.fillStyle = SIGN_BG;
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
  const wall = type.color || '#e8b48a', dark = shade(wall, -0.28);
  const dusk = Boolean(opts?.dusk);
  const bw = num(w, 120), bh = num(h, 90), bx = num(x, 0), by = num(y, 0);
  ctx.save();
  // 1. Contact shadow.
  ctx.fillStyle = 'rgba(60,45,25,0.18)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + bh - 1, bw * 0.46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // 2. White card frame.
  ctx.fillStyle = CARD_BG;
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // 3. Inset front (top 60%) + cream counter (bottom 40%).
  const inX = bx + 6, inY = by + 6, inW = bw - 12, inH = bh - 12;
  const frontH = Math.round(inH * 0.6), counterY = inY + frontH;
  const fg = ctx.createLinearGradient(inX, inY, inX, inY + frontH);
  fg.addColorStop(0, shade(wall, 0.12));
  fg.addColorStop(1, wall);
  ctx.fillStyle = fg;
  roundRect(ctx, inX, inY, inW, frontH + 8, 9);
  ctx.fill();
  ctx.fillStyle = COUNTER_BG;
  roundRect(ctx, inX, counterY, inW, inH - frontH, 9);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(inX, counterY);
  ctx.lineTo(inX + inW, counterY);
  ctx.stroke();
  // 4. Awning: 8 stripes, 7 scallops, 3px drop shadow.
  const awnX = inX, awnW = inW, awnY = inY, awnH = 22, half = awnW / 8;
  ctx.fillStyle = 'rgba(40,30,20,0.16)';
  ctx.fillRect(awnX, awnY + awnH, awnW, 3);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? shade(wall, 0.2) : wall;
    ctx.fillRect(awnX + i * half, awnY, half + 0.5, awnH);
    ctx.beginPath();
    ctx.arc(awnX + (i + 0.5) * half, awnY + awnH - 7, half / 2, 0, Math.PI);
    ctx.fill();
  }
  // 5. Two framed windows on the front.
  const winY = awnY + awnH + 8;
  for (const wx of [inX + 8, inX + inW - 42]) {
    if (dusk) {
      ctx.fillStyle = 'rgba(255,233,168,0.35)';
      roundRect(ctx, wx - 4, winY - 4, 42, 38, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#fff6e0';
    roundRect(ctx, wx, winY, 34, 30, 5);
    ctx.fill();
    const gg = ctx.createLinearGradient(wx, winY, wx, winY + 30);
    gg.addColorStop(0, dusk ? '#ffe9a8' : '#dff1f7');
    gg.addColorStop(1, dusk ? '#f6c86a' : '#b9dfe9');
    ctx.fillStyle = gg;
    roundRect(ctx, wx + 3, winY + 3, 28, 24, 3);
    ctx.fill();
  }
  // 6. Door centred on the counter strip.
  const dx = bx + bw / 2 - 15, dh = 44, dy = counterY + (bh - 6 - counterY - dh) / 2;
  ctx.fillStyle = '#fff6e0';
  roundRect(ctx, dx - 3, dy - 3, 36, dh + 6, 12);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(dx, dy + dh);
  ctx.lineTo(dx, dy + 12);
  ctx.arcTo(dx, dy, dx + 15, dy, 12);
  ctx.arcTo(dx + 30, dy, dx + 30, dy + 12, 12);
  ctx.lineTo(dx + 30, dy + dh);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COUNTER_BG;
  ctx.beginPath(); ctx.arc(dx + 24, dy + dh / 2, 2, 0, Math.PI * 2); ctx.fill();
  // 7. Name plate + type badge on the counter strip.
  const nameText = String(SHORT_NAMES[type.id] || type.sign || 'SHOP').slice(0, 7);
  ctx.font = '800 13px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textW = ctx.measureText(nameText).width;
  const plateW = Math.max(56, textW + 40), plateH = 20;
  const plateX = bx + bw / 2 - plateW / 2, plateY = counterY - plateH - 6;
  ctx.fillStyle = CARD_BG;
  roundRect(ctx, plateX, plateY, plateW, plateH, 6);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = SIGN_INK;
  ctx.fillText(nameText, plateX + plateW / 2 + 8, plateY + plateH / 2 + 0.5);
  const badgeX = plateX + 13, badgeY = plateY + plateH / 2;
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(badgeX, badgeY, 8, 0, Math.PI * 2); ctx.fill();
  typeGlyph(ctx, type.id, badgeX, badgeY);
  // 8. Level stars + warm top highlight.
  const level = Math.max(1, Math.min(3, num(building?.level, 1)));
  for (let i = 0; i < level; i += 1) {
    star(ctx, bx + 18 + i * 13, by + bh - 10, 5);
    ctx.fillStyle = PIP_FILL;
    ctx.fill();
    ctx.strokeStyle = PIP_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bx + 10, by + 1.5);
  ctx.lineTo(bx + bw - 10, by + 1.5);
  ctx.stroke();
  ctx.restore();
}

/** Shared 30px figure: shadow, swinging legs/arms, body, head, hair, face. */
function person(ctx, p, timeMs, staff) {
  const x = num(p.x, 0), y = num(p.y, 0);
  const swing = staff ? 0 : Math.sin(num(p.walkPhase, (timeMs || 0) / 180)) * 4;
  const bob = staff ? Math.sin((timeMs || 0) / 280 + num(p.hue, 0)) : Math.sin(num(p.walkPhase, 0) * 2);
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
  ctx.strokeStyle = shade(p.color || '#3aa89a', -0.3);
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!staff) { // white collar
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-5, -7); ctx.lineTo(-1.5, -3); ctx.lineTo(-5, -3);
    ctx.moveTo(5, -7); ctx.lineTo(1.5, -3); ctx.lineTo(5, -3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -2); ctx.lineTo(-12, 1 - swing);
  ctx.moveTo(8, -2); ctx.lineTo(12, 1 + swing);
  ctx.stroke();
  const skin = staff ? (COLORS.skin[num(p.hue, 0) % COLORS.skin.length] || '#e0a67a') : (p.skin || '#e0a67a');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair || '#2c241c';
  ctx.beginPath();
  if (p.shape === 1) ctx.arc(0, -13, 6.5, Math.PI * 1.1, Math.PI * 1.9); // side sweep
  else if (p.shape === 2) ctx.arc(0, -11, 6.5, Math.PI, Math.PI * 2); // low fringe
  else ctx.arc(0, -13, 6.5, Math.PI, Math.PI * 2); // cap of hair
  ctx.fill();
  if (staff) {
    ctx.fillStyle = COLORS.cream;
    ctx.fillRect(-6, -4, 12, 13); // apron
    ctx.fillStyle = COLORS.teal;
    ctx.beginPath(); ctx.arc(0, -17, 6.5, Math.PI, Math.PI * 2); ctx.fill(); // cap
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
  if (num(p.mood, 0.6) > 0.75) ctx.arc(0, -11, 3.4, 0.15, Math.PI - 0.15); // big smile
  else if (num(p.mood, 0.6) > 0.55) ctx.arc(0, -11.5, 2.8, 0.35, Math.PI - 0.35); // mild smile
  else if (num(p.mood, 0.6) > 0.3) { ctx.moveTo(-2.5, -9.5); ctx.lineTo(2.5, -9.5); } // flat
  else ctx.arc(0, -8.5, 2.8, Math.PI + 0.3, -0.3); // frown
  ctx.stroke();
  if (staff) {
    ctx.fillStyle = '#c4784a';
    ctx.fillRect(10, -4, 6, 3); // tray held out
  }
  ctx.restore();
}

export function drawCustomer(ctx, customer, timeMs) {
  const c = customer || {};
  person(ctx, c, timeMs, false);
  if (c.phase === 'queuing') {
    const p = Math.max(0, Math.min(1, num(c.patience, 11) / (num(c.patienceMax, 16) || 16)));
    ctx.save();
    ctx.translate(num(c.x, 0), num(c.y, 0));
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.arc(0, -26, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PIP_FILL;
    ctx.beginPath(); ctx.arc(0, -26, 8, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (c.phase === 'ordering') {
    ctx.save();
    ctx.translate(num(c.x, 0) + 14, num(c.y, 0) - 26);
    ctx.fillStyle = SIGN_BG;
    roundRect(ctx, -7, -7, 14, 12, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 4); ctx.lineTo(-10, 9); ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SIGN_INK;
    for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.arc(i * 4, -1, 1.2, 0, Math.PI * 2); ctx.fill(); }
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
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PIP_EDGE;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(x - 1.6, y - 1.6, 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
