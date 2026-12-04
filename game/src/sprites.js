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
  const glowAmt = num(opts?.windowGlow, (opts?.dusk || opts?.night) ? 1 : 0);
  const bw = num(w, 120), bh = num(h, 90), bx = num(x, 0), by = num(y, 0);
  ctx.save();
  // 1. Contact shadow.
  ctx.fillStyle = 'rgba(60,45,25,0.20)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + bh - 1, bw * 0.47, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // 2. White card frame.
  ctx.fillStyle = CARD_BG;
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // 3. Inset front (top 58%) + cream counter + sidewalk strip along bottom.
  const inX = bx + 6, inY = by + 6, inW = bw - 12, inH = bh - 12;
  const walkH = 11, walkY = inY + inH - walkH;
  const frontH = Math.round((inH - walkH) * 0.62), counterY = inY + frontH;
  ctx.save();
  roundRect(ctx, inX, inY, inW, inH, 9);
  ctx.clip();
  const fg = ctx.createLinearGradient(inX, inY, inX, inY + frontH);
  fg.addColorStop(0, shade(wall, 0.14));
  fg.addColorStop(1, wall);
  ctx.fillStyle = fg;
  ctx.fillRect(inX, inY, inW, frontH + 4);
  ctx.fillStyle = COUNTER_BG;
  ctx.fillRect(inX, counterY, inW, walkY - counterY);
  // Bottom sidewalk strip.
  ctx.fillStyle = COLORS.sidewalk || '#e8dbc1';
  ctx.fillRect(inX, walkY, inW, walkH);
  ctx.fillStyle = COLORS.sidewalkEdge || '#c8b38d';
  ctx.fillRect(inX, walkY, inW, 2);
  // Directional side shading: bright left highlight, shaded right edge.
  const sideGrad = ctx.createLinearGradient(inX, inY, inX + inW, inY);
  sideGrad.addColorStop(0, 'rgba(255,255,245,0.24)');
  sideGrad.addColorStop(0.18, 'rgba(255,255,245,0)');
  sideGrad.addColorStop(0.82, 'rgba(28,18,8,0)');
  sideGrad.addColorStop(1, 'rgba(28,18,8,0.20)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(inX, inY, inW, inH);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(inX, counterY);
  ctx.lineTo(inX + inW, counterY);
  ctx.stroke();
  // 4. Awning: 8 stripes, scallops, soft cast shadow on facade.
  const awnX = inX, awnW = inW, awnY = inY + 14, awnH = 18, half = awnW / 8;
  const awnSh = ctx.createLinearGradient(awnX, awnY + awnH, awnX, awnY + awnH + 14);
  awnSh.addColorStop(0, 'rgba(30,18,8,0.26)');
  awnSh.addColorStop(1, 'rgba(30,18,8,0)');
  ctx.fillStyle = awnSh;
  ctx.fillRect(awnX, awnY + awnH, awnW, 14);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? shade(wall, 0.24) : wall;
    ctx.fillRect(awnX + i * half, awnY, half + 0.5, awnH);
    ctx.beginPath();
    ctx.arc(awnX + (i + 0.5) * half, awnY + awnH, half / 2, 0, Math.PI);
    ctx.fill();
  }
  // 5. Two framed windows with warm interior glow.
  const winY = awnY + awnH + 8;
  for (const wx of [inX + 8, inX + inW - 42]) {
    if (glowAmt > 0) {
      ctx.fillStyle = `rgba(255,212,110,${(0.32 + glowAmt * 0.24).toFixed(2)})`;
      roundRect(ctx, wx - 5, winY - 5, 44, 38, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#fff6e0';
    roundRect(ctx, wx, winY, 34, 28, 5);
    ctx.fill();
    const gg = ctx.createLinearGradient(wx, winY, wx, winY + 28);
    gg.addColorStop(0, glowAmt > 0 ? '#fff2b2' : '#fff6d8');
    gg.addColorStop(1, glowAmt > 0 ? '#f6b84c' : '#f2d99b');
    ctx.fillStyle = gg;
    roundRect(ctx, wx + 3, winY + 3, 28, 22, 3);
    ctx.fill();
  }
  // 6. Door resting on the sidewalk strip.
  const dx = bx + bw / 2 - 14, dh = Math.min(36, Math.max(20, walkY - counterY - 4)), dy = walkY - dh;
  ctx.fillStyle = '#fff6e0';
  roundRect(ctx, dx - 3, dy - 3, 34, dh + 3, 10);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(dx, dy + dh);
  ctx.lineTo(dx, dy + 10);
  ctx.arcTo(dx, dy, dx + 14, dy, 10);
  ctx.arcTo(dx + 28, dy, dx + 28, dy + 10, 10);
  ctx.lineTo(dx + 28, dy + dh);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COUNTER_BG;
  ctx.beginPath(); ctx.arc(dx + 22, dy + dh / 2, 2, 0, Math.PI * 2); ctx.fill();
  // 7. Single hanging sign above the awning (no duplicate name).
  const nameText = String(SHORT_NAMES[type.id] || type.sign || 'SHOP').slice(0, 7);
  ctx.font = '800 12px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textW = ctx.measureText(nameText).width;
  const plateW = Math.max(54, textW + 34), plateH = 18;
  const plateX = bx + bw / 2 - plateW / 2, plateY = inY + 1;
  ctx.fillStyle = CARD_BG;
  roundRect(ctx, plateX, plateY, plateW, plateH, 6);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = SIGN_INK;
  ctx.fillText(nameText, plateX + plateW / 2 + 7, plateY + plateH / 2 + 0.5);
  const badgeX = plateX + 12, badgeY = plateY + plateH / 2;
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(badgeX, badgeY, 7, 0, Math.PI * 2); ctx.fill();
  typeGlyph(ctx, type.id, badgeX, badgeY);
  ctx.restore();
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
      const label = String(p.text ?? '');
      ctx.font = '800 13px -apple-system, "Segoe UI", Roboto, sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = Math.max(30, tw + 12), ph = 20;
      const good = p.good !== false;
      ctx.fillStyle = 'rgba(20,30,24,0.16)';
      roundRect(ctx, x - pw / 2, y - ph / 2 + 2, pw, ph, 10);
      ctx.fill();
      ctx.fillStyle = '#fffdf5';
      roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, 10);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = good ? '#1f7a4d' : '#c94545';
      ctx.stroke();
      ctx.fillStyle = good ? '#16683f' : '#b83232';
      ctx.fillText(label, x, y + 0.5);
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
