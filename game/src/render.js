// Sky, plaza ground and slot cards. Buildings, customers and staff come from sprites.js.
import { BUILDINGS, COLORS, PLAZA, VIEW, buildingById, salePrice, slotRects, unlockCostFor } from './config.js';
import { drawBuilding, drawCustomer, drawParticles, drawStaff } from './sprites.js';

const FONT = '600 15px -apple-system, "Segoe UI", Roboto, sans-serif';
const RECTS = slotRects();
const CLOUDS = [[90, 48, 1], [380, 68, 0.78], [740, 42, 1.08], [1060, 64, 0.85]];
const BIRDS = [
  { x: 240, y: 34, s: 1.0, spd: 14, ph: 0.4 },
  { x: 282, y: 46, s: 0.78, spd: 14, ph: 1.9 },
  { x: 640, y: 28, s: 0.9, spd: 11, ph: 3.1 },
  { x: 890, y: 42, s: 0.82, spd: 16, ph: 4.5 },
];
const PX = PLAZA.x, PY = PLAZA.y, PW = PLAZA.width, PH = PLAZA.height;
const SKY = [
  {
    test: (h) => h >= 5 && h < 8,
    top: '#f3b289', mid: '#f7cfa8', bot: '#dfeaf4',
    far: ['#b4a8bc', '#a69db3', '#bcaebc'],
    near: ['#867f99', '#797490', '#9288a1'],
    mist: 'rgba(255,222,188,0.58)',
    cloud: 'rgba(255,244,230,0.62)',
    sunGlow: 'rgba(255,196,120,0.48)',
    dawnDusk: true,
  },
  {
    test: (h) => h >= 8 && h < 17,
    top: '#84c5e4', mid: '#b7dfef', bot: '#eaf5f6',
    far: ['#a9c3d4', '#9db8ca', '#b4cbd9'],
    near: ['#7d9bb0', '#7090a6', '#89a5b8'],
    mist: 'rgba(238,247,248,0.68)',
    cloud: 'rgba(255,255,255,0.60)',
    sunGlow: 'rgba(255,228,148,0.44)',
  },
  {
    test: (h) => h >= 17 && h < 20,
    top: '#4c4678', mid: '#cf827a', bot: '#f4b584',
    far: ['#7a688c', '#6e5e82', '#867094'],
    near: ['#4e4466', '#433b5b', '#5a4e72'],
    mist: 'rgba(255,186,128,0.48)',
    cloud: 'rgba(255,214,178,0.46)',
    sunGlow: 'rgba(255,176,96,0.55)',
    dawnDusk: true,
  },
  {
    test: () => true,
    top: '#111c36', mid: '#1d2d52', bot: '#31446b',
    far: ['#2a3b60', '#243456', '#31436a'],
    near: ['#1b2844', '#162139', '#213050'],
    mist: 'rgba(54,74,116,0.46)',
    cloud: 'rgba(176,196,232,0.16)',
    sunGlow: 'rgba(240,242,225,0.45)',
  },
];

// Deterministic skyline profiles (two rows) and night star field.
const FAR_BUILDINGS = Array.from({ length: 19 }, (_, i) => ({
  x: i * 70 - 12,
  w: 44 + ((i * 29) % 34),
  h: 34 + ((i * 47 + 19) % 44),
  shade: i % 3,
  gable: i % 5 === 0,
  spire: i % 7 === 2,
}));
const NEAR_BUILDINGS = Array.from({ length: 16 }, (_, i) => ({
  x: i * 84 - 16,
  w: 50 + ((i * 37) % 38),
  h: 24 + ((i * 53 + 11) % 38),
  shade: i % 3,
  stepped: i % 4 === 1,
}));
const STARS = Array.from({ length: 34 }, (_, i) => {
  const s = ((i * 2654435761) >>> 0) / 4294967296;
  const t = (((i + 17) * 2246822519) >>> 0) / 4294967296;
  return {
    x: 18 + s * (VIEW.width - 36),
    y: 8 + t * (PY - 16),
    r: 0.8 + (i % 4) * 0.34,
    phase: i * 1.73,
    sparkle: i % 7 === 0,
  };
});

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

function drawSkylineRow(ctx, list, palette, base, windowAlpha, windowColor, seedShift) {
  for (let i = 0; i < list.length; i += 1) {
    const b = list[i];
    const topY = base - b.h;
    ctx.fillStyle = palette[b.shade % palette.length];
    rr(ctx, b.x, topY, b.w, b.h + 8, 3);
    ctx.fill();
    if (b.gable) {
      ctx.beginPath();
      ctx.moveTo(b.x + 2, topY + 1);
      ctx.lineTo(b.x + b.w / 2, topY - 10);
      ctx.lineTo(b.x + b.w - 2, topY + 1);
      ctx.closePath();
      ctx.fill();
    } else if (b.stepped) {
      ctx.fillRect(b.x + b.w * 0.2, topY - 7, b.w * 0.6, 8);
    } else if (b.spire) {
      ctx.fillRect(b.x + b.w * 0.48, topY - 12, 2, 13);
    }
    if (windowAlpha > 0.02) {
      ctx.fillStyle = windowColor;
      ctx.globalAlpha = windowAlpha;
      const cols = Math.max(2, Math.floor((b.w - 12) / 10));
      const rows = Math.max(1, Math.floor((b.h - 12) / 10));
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const hash = ((i + 3) * 31 + r * 17 + c * 13 + seedShift) % 11;
          if (hash < 6) continue;
          ctx.fillRect(b.x + 6 + c * 10, topY + 6 + r * 10, 3, 4);
        }
      }
      ctx.globalAlpha = 1;
    }
  }
}

function drawSky(ctx, hour, timeMs) {
  const h = Number.isFinite(hour) ? hour : 12;
  const dusk = h >= 17 && h < 20;
  const night = h >= 20 || h < 5;
  const nightFactor = night
    ? 1
    : h >= 18.8 && h < 20
      ? (h - 18.8) / 1.2
      : h >= 5 && h < 5.8
        ? 1 - (h - 5) / 0.8
        : 0;
  const windowGlow = night ? 1 : dusk ? Math.min(1, 0.6 + (h - 17) / 3.5) : 0;
  const sky = SKY.find((s) => s.test(h));
  const g = ctx.createLinearGradient(0, 0, 0, PY + 28);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.56, sky.mid);
  g.addColorStop(1, sky.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Night & late-twilight stars.
  if (nightFactor > 0.12) {
    const tSec = (timeMs || 0) / 1000;
    ctx.save();
    for (const st of STARS) {
      const tw = 0.55 + 0.45 * Math.sin(tSec * 1.8 + st.phase);
      ctx.globalAlpha = Math.min(1, nightFactor * tw * 0.92);
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      if (st.sparkle) {
        ctx.strokeStyle = 'rgba(255,249,223,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(st.x - 4, st.y); ctx.lineTo(st.x + 4, st.y);
        ctx.moveTo(st.x, st.y - 4); ctx.lineTo(st.x, st.y + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Sun with warm layered glow, or moon with cool halo.
  const t = Math.max(0, Math.min(1, (h - 6) / 15));
  const ox = 140 + t * 1000, oy = Math.max(40, 148 - Math.sin(t * Math.PI) * 98);
  if (night) {
    const glow = ctx.createRadialGradient(ox, oy, 4, ox, oy, 64);
    glow.addColorStop(0, 'rgba(240,242,225,0.48)');
    glow.addColorStop(0.5, 'rgba(210,224,248,0.16)');
    glow.addColorStop(1, 'rgba(210,224,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ox, oy, 64, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#f5f1de';
    ctx.arc(ox, oy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = 'rgba(195,200,188,0.35)';
    ctx.arc(ox - 4, oy - 3, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    const outer = ctx.createRadialGradient(ox, oy, 8, ox, oy, 128);
    outer.addColorStop(0, sky.sunGlow);
    outer.addColorStop(0.45, dusk ? 'rgba(255,186,112,0.22)' : 'rgba(255,234,166,0.20)');
    outer.addColorStop(1, 'rgba(255,224,148,0)');
    ctx.fillStyle = outer;
    ctx.beginPath(); ctx.arc(ox, oy, 128, 0, Math.PI * 2); ctx.fill();

    const inner = ctx.createRadialGradient(ox, oy, 6, ox, oy, 48);
    inner.addColorStop(0, 'rgba(255,250,214,0.88)');
    inner.addColorStop(0.55, 'rgba(255,232,158,0.38)');
    inner.addColorStop(1, 'rgba(255,232,158,0)');
    ctx.fillStyle = inner;
    ctx.beginPath(); ctx.arc(ox, oy, 48, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = dusk ? '#ffe4a2' : '#fff5cc';
    ctx.arc(ox, oy, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds.
  const drift = ((timeMs || 0) / 70) % (VIEW.width + 240);
  ctx.fillStyle = sky.cloud;
  for (const [cx, cy, s] of CLOUDS) {
    const x = ((cx + drift) % (VIEW.width + 220)) - 90;
    ctx.beginPath();
    ctx.ellipse(x, cy, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, cy + 5, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 30 * s, cy + 6, 26 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gliding birds (3-4 silhouettes) during daytime & early dusk.
  if (!night && nightFactor < 0.55) {
    const tSec = (timeMs || 0) / 1000;
    ctx.save();
    ctx.strokeStyle = dusk ? 'rgba(68,54,78,0.68)' : 'rgba(62,88,108,0.58)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const b of BIRDS) {
      const bx = ((b.x + tSec * b.spd) % (VIEW.width + 80)) - 40;
      const by = b.y + Math.sin(tSec * 1.4 + b.ph) * 2.5;
      const flap = Math.sin(tSec * 5.2 + b.ph) * 3.2 * b.s;
      const w = 7.5 * b.s;
      ctx.beginPath();
      ctx.moveTo(bx - w, by + flap);
      ctx.quadraticCurveTo(bx - w * 0.45, by - 3.6 * b.s, bx, by);
      ctx.quadraticCurveTo(bx + w * 0.45, by - 3.6 * b.s, bx + w, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Two rows of distant building silhouettes + mid atmospheric haze.
  const base = PY + 10;
  const farWinAlpha = night ? 0.55 : dusk ? 0.42 : 0.16;
  const nearWinAlpha = night ? 0.85 : dusk ? 0.68 : 0.24;
  const winCol = (night || dusk) ? '#ffdc86' : '#f4fbff';
  drawSkylineRow(ctx, FAR_BUILDINGS, sky.far, base - 4, farWinAlpha, winCol, 1);

  const midHaze = ctx.createLinearGradient(0, base - 52, 0, base + 4);
  midHaze.addColorStop(0, 'rgba(255,255,255,0)');
  midHaze.addColorStop(1, sky.mist);
  ctx.fillStyle = midHaze;
  ctx.fillRect(0, base - 52, VIEW.width, 56);

  drawSkylineRow(ctx, NEAR_BUILDINGS, sky.near, base, nearWinAlpha, winCol, 7);

  // Horizon mist gradient blending skyline into plaza.
  const horizonMist = ctx.createLinearGradient(0, base - 26, 0, base + 14);
  horizonMist.addColorStop(0, 'rgba(255,248,236,0)');
  horizonMist.addColorStop(0.65, sky.mist);
  horizonMist.addColorStop(1, night ? 'rgba(34,48,78,0.22)' : 'rgba(246,232,202,0.52)');
  ctx.fillStyle = horizonMist;
  ctx.fillRect(0, base - 26, VIEW.width, 40);

  return { dusk, night, nightFactor, windowGlow };
}

function drawGround(ctx, skyInfo) {
  const g = ctx.createLinearGradient(0, PY, 0, PY + PH);
  g.addColorStop(0, '#f4e8ce');
  g.addColorStop(1, '#eadbc0');
  ctx.fillStyle = g;
  ctx.fillRect(PX, PY, PW, PH);

  // Large stone flagstone grid (two subtle alternating tones, faint grout so it never reads as brick).
  ctx.save();
  ctx.beginPath(); ctx.rect(PX, PY, PW, PH); ctx.clip();
  const tileW = 72, tileH = 62;
  const cols = Math.ceil(PW / tileW), rows = Math.ceil(PH / tileH);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,251,240,0.24)' : 'rgba(176,148,108,0.08)';
      ctx.fillRect(PX + c * tileW, PY + r * tileH, tileW, tileH);
    }
  }
  ctx.strokeStyle = 'rgba(148,120,82,0.075)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < cols; c += 1) {
    const x = PX + c * tileW + 0.5;
    ctx.moveTo(x, PY); ctx.lineTo(x, PY + PH);
  }
  for (let r = 1; r < rows; r += 1) {
    const y = PY + r * tileH + 0.5;
    ctx.moveTo(PX, y); ctx.lineTo(PX + PW, y);
  }
  ctx.stroke();

  // Central circular paving medallion.
  const mcx = PX + PW * 0.5, mcy = PY + PH * 0.5;
  ctx.fillStyle = 'rgba(255,250,238,0.34)';
  ctx.beginPath(); ctx.arc(mcx, mcy, 128, 0, Math.PI * 2); ctx.fill();
  const wedges = 16;
  for (let i = 0; i < wedges; i += 1) {
    const a0 = (i / wedges) * Math.PI * 2;
    const a1 = ((i + 1) / wedges) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(176,148,108,0.12)' : 'rgba(255,251,242,0.22)';
    ctx.beginPath();
    ctx.arc(mcx, mcy, 114, a0, a1);
    ctx.arc(mcx, mcy, 74, a1, a0, true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(145,118,80,0.16)';
  ctx.lineWidth = 1.5;
  for (const rad of [128, 114, 74, 42]) {
    ctx.beginPath(); ctx.arc(mcx, mcy, rad, 0, Math.PI * 2); ctx.stroke();
  }
  // 8-point inlaid stone rosette at the center.
  ctx.fillStyle = 'rgba(178,148,104,0.16)';
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? 36 : 16;
    const px = mcx + Math.cos(ang) * rad;
    const py = mcy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(145,118,80,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Soft pool of light over the middle of the plaza.
  const pool = ctx.createRadialGradient(640, 250, 30, 640, 250, PW * 0.7);
  pool.addColorStop(0, 'rgba(255,250,225,0.42)');
  pool.addColorStop(1, 'rgba(255,250,225,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(PX, PY, PW, PH);

  // A few stable pebbles (fixed LCG so every frame matches).
  let seed = 20261203;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = 'rgba(120,95,60,0.08)';
  for (let i = 0; i < 12; i += 1) {
    const pxp = PX + 20 + next() * (PW - 40);
    const pyp = PY + 40 + next() * (PH - 110);
    ctx.beginPath();
    ctx.arc(pxp, pyp, 1 + next() * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,246,214,0.40)';
  ctx.fillRect(PX, PY, PW, 32);

  // Lower promenade strip.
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

  // Ambient cool wash at late dusk / night so warm lamps & windows pop.
  const nf = skyInfo?.nightFactor ?? 0;
  if (nf > 0.02) {
    ctx.fillStyle = `rgba(18,28,58,${(0.28 * nf).toFixed(3)})`;
    ctx.fillRect(0, PY, VIEW.width, VIEW.height - PY);
  }

  const shade = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 260, VIEW.width / 2, VIEW.height / 2, 720);
  shade.addColorStop(0, 'rgba(40,30,15,0)');
  shade.addColorStop(1, 'rgba(40,30,15,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawGroundShadow(ctx, cx, cy, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(48,34,16,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanterTree(ctx, cx, cy) {
  drawGroundShadow(ctx, cx, cy + 16, 17, 6.5, 0.22);
  // Terracotta planter box with rim and side shading.
  ctx.fillStyle = '#b97b4b';
  rr(ctx, cx - 12, cy - 2, 24, 18, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(35,18,6,0.18)';
  rr(ctx, cx + 2, cy - 2, 10, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#ce8f5c';
  rr(ctx, cx - 14, cy - 5, 28, 6, 3);
  ctx.fill();
  ctx.strokeStyle = '#7e4e2a';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Trunk.
  ctx.fillStyle = COLORS.trunk || '#8a5a32';
  ctx.fillRect(cx - 2.5, cy - 16, 5, 12);
  // Layered leafy canopy.
  ctx.fillStyle = '#477f44';
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 19, 10, 0, Math.PI * 2);
  ctx.arc(cx + 8, cy - 19, 10, 0, Math.PI * 2);
  ctx.arc(cx, cy - 27, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#62a156';
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 22, 8.5, 0, Math.PI * 2);
  ctx.arc(cx + 4, cy - 24, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(182,226,144,0.42)';
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 27, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBench(ctx, cx, cy) {
  drawGroundShadow(ctx, cx, cy + 13, 22, 6, 0.22);
  // Wrought-iron legs.
  ctx.fillStyle = '#3b464f';
  ctx.fillRect(cx - 16, cy + 3, 3, 9);
  ctx.fillRect(cx + 13, cy + 3, 3, 9);
  // Backrest & seat slats (warm wood).
  ctx.fillStyle = '#a86d3e';
  rr(ctx, cx - 19, cy - 10, 38, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#c48652';
  rr(ctx, cx - 19, cy - 3, 38, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#d69c68';
  rr(ctx, cx - 20, cy + 2, 40, 5, 2);
  ctx.fill();
  ctx.strokeStyle = '#6e4524';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Armrest caps.
  ctx.fillStyle = '#3b464f';
  ctx.fillRect(cx - 19, cy - 4, 2.5, 9);
  ctx.fillRect(cx + 16.5, cy - 4, 2.5, 9);
}

function drawFountain(ctx, cx, cy, timeMs) {
  drawGroundShadow(ctx, cx, cy + 14, 26, 10, 0.24);
  // Outer stone rim.
  ctx.fillStyle = COLORS.fountainStone || '#d9ceb9';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 23, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a89a82';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Water basin.
  const wg = ctx.createRadialGradient(cx - 4, cy, 2, cx, cy + 3, 20);
  wg.addColorStop(0, '#9be2eb');
  wg.addColorStop(1, COLORS.fountainWater || '#6ec4cf');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, 18.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Animated water ripple.
  const phase = ((timeMs || 0) / 900) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${(0.55 * (1 - phase)).toFixed(2)})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, 5 + phase * 11, 2.5 + phase * 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Center pedestal & upper bowl.
  ctx.fillStyle = '#c8bca6';
  ctx.fillRect(cx - 3.5, cy - 10, 7, 13);
  ctx.fillStyle = '#e4dac7';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, 8.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a89a82';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Two delicate water arcs.
  const bob = Math.sin((timeMs || 0) / 220) * 1.2;
  ctx.strokeStyle = 'rgba(235,252,255,0.82)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.quadraticCurveTo(cx - 9, cy - 20 - bob, cx - 12, cy + 1);
  ctx.moveTo(cx, cy - 12);
  ctx.quadraticCurveTo(cx + 9, cy - 20 + bob, cx + 12, cy + 1);
  ctx.stroke();
}

function drawProps(ctx, skyInfo, timeMs) {
  const dusk = Boolean(skyInfo?.dusk);
  const night = Boolean(skyInfo?.night);
  const nf = skyInfo?.nightFactor ?? 0;
  const lit = dusk || night;
  const poolStrength = night ? 1 : dusk ? 0.5 + nf * 0.5 : 0;

  // 4 corner planters + trees.
  const planters = [
    [22, 128],
    [22, 560],
    [882, 126],
    [882, 562],
  ];
  for (const [x, y] of planters) drawPlanterTree(ctx, x, y);

  // 2 plaza benches along the right promenade.
  drawBench(ctx, 880, 224);
  drawBench(ctx, 880, 456);

  // 1 small plaza fountain centered between the benches.
  drawFountain(ctx, 882, 340, timeMs);

  // Streetlamps with soft base shadows and warm night/dusk light pools.
  const lamps = [
    [22, 336],
    [882, 172],
    [882, 508],
    [446, 98],
  ];
  for (const [x, y] of lamps) {
    const baseY = y + 34;
    if (lit && poolStrength > 0) {
      ctx.save();
      ctx.translate(x, baseY + 4);
      ctx.scale(1.3, 0.72);
      const pool = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
      pool.addColorStop(0, `rgba(255,216,126,${(0.38 * poolStrength).toFixed(3)})`);
      pool.addColorStop(0.55, `rgba(255,196,92,${(0.15 * poolStrength).toFixed(3)})`);
      pool.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawGroundShadow(ctx, x, baseY + 2, 10, 3.8, 0.24);
    ctx.strokeStyle = COLORS.lamp || '#3d4a55';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, y - 4);
    ctx.stroke();
    ctx.fillStyle = COLORS.lamp || '#3d4a55';
    ctx.fillRect(x - 4, baseY - 3, 8, 4);
    if (lit && poolStrength > 0) {
      const halo = ctx.createRadialGradient(x, y - 7, 2, x, y - 7, 28);
      halo.addColorStop(0, `rgba(255,232,158,${(0.68 * poolStrength).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255,210,112,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y - 7, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit ? (COLORS.lampGlow || '#ffd27a') : '#ece4d6';
    ctx.beginPath();
    ctx.arc(x, y - 7, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.lamp || '#3d4a55';
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 10);
    ctx.lineTo(x, y - 16);
    ctx.lineTo(x + 7, y - 10);
    ctx.closePath();
    ctx.fill();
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

function darken(hex, amount) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const f = 1 - amount;
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

function hexParts(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex, a) {
  const p = hexParts(hex);
  return p ? `rgba(${p[0]},${p[1]},${p[2]},${a})` : `rgba(242,193,78,${a})`;
}

function lighten(hex, amount) {
  const p = hexParts(hex);
  if (!p) return null;
  const f = (v) => Math.round(v + (255 - v) * amount);
  return `rgb(${f(p[0])},${f(p[1])},${f(p[2])})`;
}

function typeGlyph(ctx, typeId, x, y, size, colour) {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.lineCap = 'round';
  if (typeId === 'lemonade') {
    ctx.beginPath(); ctx.arc(x, y + size * 0.1, size * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + size * 0.05, y - size * 0.3);
    ctx.quadraticCurveTo(x + size * 0.42, y - size * 0.42, x + size * 0.38, y - size * 0.02);
    ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.1, x + size * 0.05, y - size * 0.3);
    ctx.fill();
  } else if (typeId === 'coffee') {
    rr(ctx, x - size * 0.36, y - size * 0.34, size * 0.6, size * 0.68, size * 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(x + size * 0.3, y, size * 0.2, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  } else if (typeId === 'bakery') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(x + i * size * 0.34, y + size * 0.22, size * 0.26, Math.PI, 0);
      ctx.stroke();
    }
  } else if (typeId === 'dessert') {
    rr(ctx, x - size * 0.32, y - size * 0.1, size * 0.64, size * 0.42, size * 0.08); ctx.fill();
    ctx.lineWidth = Math.max(1.6, size * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y - size * 0.12); ctx.lineTo(x, y - size * 0.42); ctx.stroke();
  } else if (typeId === 'arcade') {
    ctx.beginPath(); ctx.arc(x, y + size * 0.12, size * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.42);
    ctx.lineTo(x + size * 0.3, y - size * 0.18);
    ctx.stroke();
  } else {
    rr(ctx, x - size * 0.34, y - size * 0.12, size * 0.62, size * 0.52, size * 0.12); ctx.fill();
    ctx.lineWidth = Math.max(1.6, size * 0.09);
    for (const sx of [-size * 0.14, size * 0.12]) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y - size * 0.26);
      ctx.quadraticCurveTo(x + sx + size * 0.12, y - size * 0.4, x + sx, y - size * 0.52);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
}

// First time each ordering customer was seen, so the +$ text can rise once.
const orderSeen = new WeakMap();

function drawShopCard(ctx, rect, built, opts) {
  const type = buildingById(built?.typeId);
  const base = (type && type.color) || '#f2c14e';
  const dark = darken(base, 0.3) || '#aa8436';
  const light = lighten(base, 0.45) || '#f7dc9c';
  const shortName = (type && (type.sign || type.name)) || 'Shop';
  const level = Math.min(3, Math.max(1, Math.round(built?.level ?? 1)));
  const glowAmt = Number.isFinite(opts?.windowGlow) ? opts.windowGlow : (opts?.dusk || opts?.night ? 1 : 0);
  const { x, y } = rect, w = rect.width, h = rect.height;
  const roofH = 38;
  const awnH = 19;
  const awnY = y + roofH;
  const walkH = 14;
  const walkY = y + h - walkH;
  const counterY = y + h * 0.55;
  const counterH = walkY - counterY;

  const starPath = (cx, cy, r) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  ctx.save();
  // Drop shadow under card.
  ctx.fillStyle = 'rgba(72,54,28,0.22)';
  rr(ctx, x + 2, y + 8, w, h, 16);
  ctx.fill();

  // Card body: opaque warm base washed in the type colour.
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = rgba(base, 0.55);
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Body content clipped to the card.
  ctx.save();
  rr(ctx, x + 2, y + 2, w - 4, h - 4, 14);
  ctx.clip();

  // Counter band between upper facade and sidewalk.
  ctx.fillStyle = '#fff6e2';
  ctx.fillRect(x, counterY, w, counterH);
  ctx.fillStyle = dark;
  ctx.fillRect(x, counterY, w, 2);

  // Sidewalk strip along the bottom of the card.
  ctx.fillStyle = COLORS.sidewalk || '#e8dbc1';
  ctx.fillRect(x, walkY, w, walkH);
  ctx.fillStyle = COLORS.sidewalkEdge || '#c8b38d';
  ctx.fillRect(x, walkY, w, 2.5);
  ctx.fillStyle = 'rgba(255,252,244,0.62)';
  ctx.fillRect(x, walkY + 2.5, w, 1.2);
  ctx.strokeStyle = 'rgba(130,104,68,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let sx = x + 32; sx < x + w - 12; sx += 34) {
    ctx.moveTo(sx + 0.5, walkY + 2);
    ctx.lineTo(sx + 0.5, y + h);
  }
  ctx.stroke();

  // Directional side shading: bright sunlit left edge, deeper shaded right edge.
  const sideGrad = ctx.createLinearGradient(x, y, x + w, y);
  sideGrad.addColorStop(0, 'rgba(255,255,246,0.28)');
  sideGrad.addColorStop(0.18, 'rgba(255,255,246,0)');
  sideGrad.addColorStop(0.80, 'rgba(30,18,8,0)');
  sideGrad.addColorStop(1, 'rgba(30,18,8,0.22)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(x, y, w, h);

  // Door centred in the counter band, resting on the sidewalk curb.
  const dw = Math.min(34, w * 0.22), dh = Math.min(40, counterH * 0.80);
  const dx = x + w / 2 - dw / 2, dy = walkY - dh;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx, dy + dh);
  ctx.lineTo(dx, dy + 10);
  ctx.arcTo(dx, dy, dx + dw, dy, 10);
  ctx.arcTo(dx + dw, dy, dx + dw, dy + dh, 10);
  ctx.lineTo(dx + dw, dy + dh);
  ctx.closePath();
  ctx.strokeStyle = '#fff6e2';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.fillStyle = '#fff6e2';
  ctx.beginPath(); ctx.arc(dx + dw - 7, dy + dh / 2, 2.3, 0, Math.PI * 2); ctx.fill();

  // Windows with warm interior lighting; enhanced bloom & light spill at dusk/night.
  const winW = Math.min(44, w * 0.25), winH = Math.min(28, counterH * 0.54);
  const winY = counterY + (counterH - winH) * 0.45;
  for (const wx of [x + w * 0.20 - winW / 2, x + w * 0.80 - winW / 2]) {
    if (glowAmt > 0.02) {
      // Outer warm glow halo around the window.
      ctx.save();
      const halo = ctx.createRadialGradient(
        wx + winW / 2, winY + winH / 2, 4,
        wx + winW / 2, winY + winH / 2, winW * 0.95,
      );
      halo.addColorStop(0, `rgba(255,212,110,${(0.55 * glowAmt).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255,190,72,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(wx - 18, winY - 14, winW + 36, winH + 34);
      // Warm light spill onto the sidewalk below.
      ctx.fillStyle = `rgba(255,218,128,${(0.36 * glowAmt).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(wx + winW / 2, walkY + walkH * 0.52, winW * 0.56, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    if (glowAmt > 0.02) {
      ctx.shadowColor = `rgba(255,186,68,${(0.92 * glowAmt).toFixed(2)})`;
      ctx.shadowBlur = 12 * glowAmt;
    }
    const wg = ctx.createLinearGradient(wx, winY, wx, winY + winH);
    if (glowAmt > 0.02) {
      wg.addColorStop(0, '#fff7c8');
      wg.addColorStop(0.55, '#ffe082');
      wg.addColorStop(1, '#f4ae42');
    } else {
      wg.addColorStop(0, '#fff7dc');
      wg.addColorStop(1, '#f2d89c');
    }
    ctx.fillStyle = wg;
    rr(ctx, wx, winY, winW, winH, 5);
    ctx.fill();
    ctx.restore();
    // Subtle diagonal glass highlight + mullion crossbar.
    ctx.save();
    rr(ctx, wx + 2, winY + 2, winW - 4, winH - 4, 3);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath();
    ctx.moveTo(wx + 4, winY); ctx.lineTo(wx + 15, winY);
    ctx.lineTo(wx + 6, winY + winH); ctx.lineTo(wx - 2, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(base, 0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(wx + winW / 2, winY + 2); ctx.lineTo(wx + winW / 2, winY + winH - 2);
    ctx.moveTo(wx + 2, winY + winH * 0.52); ctx.lineTo(wx + winW - 2, winY + winH * 0.52);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    rr(ctx, wx, winY, winW, winH, 5);
    ctx.stroke();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1;
    rr(ctx, wx + 2.5, winY + 2.5, winW - 5, winH - 5, 3);
    ctx.stroke();
  }

  // Roofline header backing.
  ctx.fillStyle = dark;
  ctx.fillRect(x, y, w, roofH);
  // Subtle roof side lighting.
  const roofShade = ctx.createLinearGradient(x, y, x + w, y);
  roofShade.addColorStop(0, 'rgba(255,255,255,0.16)');
  roofShade.addColorStop(0.5, 'rgba(255,255,255,0)');
  roofShade.addColorStop(1, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = roofShade;
  ctx.fillRect(x, y, w, roofH);

  // Awning cast shadow onto the facade below the awning.
  const stripes = Math.max(6, Math.round(w / 26)), sw = w / stripes, scallop = sw / 2;
  const awnCast = ctx.createLinearGradient(x, awnY + awnH, x, awnY + awnH + 18);
  awnCast.addColorStop(0, 'rgba(28,16,6,0.32)');
  awnCast.addColorStop(0.55, 'rgba(28,16,6,0.12)');
  awnCast.addColorStop(1, 'rgba(28,16,6,0)');
  ctx.fillStyle = awnCast;
  ctx.fillRect(x, awnY + awnH, w, 18);
  ctx.fillStyle = 'rgba(28,16,6,0.24)';
  for (let s = 0; s < stripes; s += 1) {
    ctx.beginPath();
    ctx.arc(x + s * sw + scallop, awnY + awnH + 5, scallop, 0, Math.PI);
    ctx.fill();
  }
  // Striped scalloped awning.
  for (let s = 0; s < stripes; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? (lighten(base, 0.45) || light) : base;
    ctx.fillRect(x + s * sw, awnY, sw + 0.5, awnH);
    ctx.beginPath();
    ctx.arc(x + s * sw + scallop, awnY + awnH, scallop, 0, Math.PI);
    ctx.fill();
  }
  // Subtle left/right shade across awning for volume.
  ctx.fillStyle = sideGrad;
  ctx.fillRect(x, awnY, w, awnH + scallop);

  // Single hanging signboard above the awning (name appears once, never duplicated).
  ctx.font = '800 15px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const signTextW = ctx.measureText(shortName).width;
  const signW = Math.min(w - 92, Math.max(88, signTextW + 26));
  const signH = 24;
  const signX = x + w / 2 - signW / 2;
  const signY = y + 8;
  // Iron hanging brackets.
  ctx.strokeStyle = 'rgba(255,248,232,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(signX + 14, y + 2); ctx.lineTo(signX + 14, signY + 2);
  ctx.moveTo(signX + signW - 14, y + 2); ctx.lineTo(signX + signW - 14, signY + 2);
  ctx.stroke();
  // Plaque shadow & body.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  rr(ctx, signX + 1, signY + 2.5, signW, signH, 7);
  ctx.fill();
  ctx.fillStyle = '#fffdf6';
  rr(ctx, signX, signY, signW, signH, 7);
  ctx.fill();
  ctx.strokeStyle = darken(base, 0.44) || dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#243533';
  ctx.fillText(shortName, signX + signW / 2, signY + signH / 2 + 0.5);

  // Lv pill, top-right of the header band.
  ctx.font = '700 11px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#fff6e2';
  rr(ctx, x + w - 44, y + 10, 36, 17, 8.5);
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.fillText(`Lv ${level}`, x + w - 26, y + 19);

  // Glyph badge, top-left of the body between awning and counter.
  const bcx = x + 32, bcy = (awnY + awnH + counterY) / 2 + 2;
  ctx.fillStyle = 'rgba(30,18,8,0.16)';
  ctx.beginPath(); ctx.arc(bcx, bcy + 2, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bcx, bcy, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  typeGlyph(ctx, type && type.id, bcx, bcy, 24, dark);

  // Level stars tucked above the sidewalk on bottom-right.
  const starY = walkY - 9, starR = 6;
  for (let s = 0; s < 3; s += 1) {
    const sxp = x + w - 18 - (2 - s) * 16;
    starPath(ctx, sxp, starY, starR);
    if (s < level) {
      ctx.fillStyle = '#f7b731';
      ctx.fill();
    }
    ctx.strokeStyle = s < level ? '#8a5a00' : 'rgba(138,90,0,0.28)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // Inner highlight rim.
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 1;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 13);
  ctx.stroke();

  ctx.restore();
  ctx.textAlign = 'center';
}

function drawSlotShadows(ctx, state) {
  for (let i = 0; i < (state?.buildings?.length ?? 0); i += 1) {
    if (!state.buildings[i]) continue;
    const r = RECTS[i];
    if (!r) continue;
    const w = r.width * 0.84;
    ctx.fillStyle = 'rgba(72,54,28,0.18)';
    ctx.beginPath();
    ctx.ellipse(r.x + r.width / 2, r.y + r.height - 4, w / 2, 12, 0, 0, Math.PI * 2);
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
    ctx.fillStyle = 'rgba(255,251,240,0.90)';
    rr(ctx, r.x, r.y, r.width, r.height, 16);
    ctx.fill();
    ctx.restore();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = '#d8c39a';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.width, r.height, 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(180,150,105,0.35)';
    ctx.lineWidth = 2;
    rr(ctx, r.x + 12, r.y + 12, r.width - 24, r.height - 24, 10);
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

// Match each DOM log row to its shop color (or a clean fallback accent) without modifying ui.js.
let lastLogSig = '';
const SHOP_MATCHERS = [
  { re: /rooftop|espresso/i, id: 'rooftop' },
  { re: /arcade/i, id: 'arcade' },
  { re: /dessert|sweet|cake/i, id: 'dessert' },
  { re: /bakery|bread/i, id: 'bakery' },
  { re: /coffee|java/i, id: 'coffee' },
  { re: /lemonade|lemon/i, id: 'lemonade' },
];

function logDotColor(text, index, builtColors) {
  const s = String(text || '');
  for (const m of SHOP_MATCHERS) {
    if (m.re.test(s)) {
      const b = buildingById(m.id);
      if (b?.color) return b.color;
    }
  }
  if (/staff|barista|hired/i.test(s)) return '#2f9e8f';
  if (/unlock|plot/i.test(s)) return '#e07a2f';
  if (/sold|walk/i.test(s)) return '#c45c4a';
  if (/paid|wage|price/i.test(s)) return '#5aa7e0';
  if (/reputation|star/i.test(s)) return '#f0c14a';
  if (builtColors.length > 0) return builtColors[index % builtColors.length];
  return BUILDINGS[index % BUILDINGS.length].color;
}

function syncLogDots(state) {
  if (typeof document === 'undefined') return;
  const logEl = document.getElementById('log');
  if (!logEl) return;
  const rows = logEl.querySelectorAll('.log-row');
  if (!rows.length) return;
  const builtColors = [];
  for (const b of state?.buildings ?? []) {
    const col = buildingById(b?.typeId)?.color;
    if (col && !builtColors.includes(col)) builtColors.push(col);
  }
  let sig = builtColors.join(',');
  for (const row of rows) sig += `|${row.textContent || ''}`;
  if (sig === lastLogSig) return;
  lastLogSig = sig;
  rows.forEach((row, i) => {
    const dot = row.querySelector('i');
    if (!dot) return;
    const col = logDotColor(row.textContent, i, builtColors);
    dot.style.background = col;
    dot.style.boxShadow = '0 0 0 1.5px rgba(15,71,68,0.20)';
  });
}

function drawPriceTag(ctx, x, y, label) {
  ctx.save();
  ctx.font = '800 13px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width;
  const pw = Math.max(34, tw + 12), ph = 20;
  ctx.fillStyle = 'rgba(20,32,24,0.22)';
  rr(ctx, x - pw / 2, y - ph / 2 + 2, pw, ph, 10);
  ctx.fill();
  ctx.fillStyle = '#fffdf5';
  rr(ctx, x - pw / 2, y - ph / 2, pw, ph, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1f7a4d';
  ctx.stroke();
  ctx.fillStyle = '#15663d';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

export function drawScene(ctx, state, field, ui, timeMs) {
  const skyInfo = drawSky(ctx, state?.hour ?? 12, timeMs);
  drawGround(ctx, skyInfo);
  // Soft warm glow behind the whole shop block (muted slightly at night).
  const glow = ctx.createRadialGradient(640, 300, 20, 640, 300, 480);
  const glowA = skyInfo.night ? 0.16 : 0.46;
  glow.addColorStop(0, `rgba(255,246,220,${glowA})`);
  glow.addColorStop(1, 'rgba(255,246,220,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSlotShadows(ctx, state);
  drawProps(ctx, skyInfo, timeMs);
  drawSlots(ctx, state, ui);
  for (let i = 0; i < (state?.buildings?.length ?? 0); i += 1) {
    const built = state.buildings[i];
    const r = RECTS[i];
    if (!built || !r) continue;
    try { drawShopCard(ctx, r, built, skyInfo); } catch { /* skip this one */ }
  }
  const crowd = field?.customers ?? state?.customers ?? [];
  for (const person of crowd) {
    try { drawCustomer(ctx, person, timeMs); } catch { /* skip this one */ }
  }
  // Crisp "+$N" floating price tags beside ordering customers.
  const t = timeMs || 0;
  const ordering = crowd.filter((c) => c && c.phase === 'ordering').slice(0, 5);
  for (let i = 0; i < ordering.length; i += 1) {
    const c = ordering[i];
    if (!orderSeen.has(c)) orderSeen.set(c, t);
    const rise = Math.min(10, ((t - orderSeen.get(c)) / 300) * 10);
    const bob = Math.sin(t / 460 + i) * 2;
    const built = state?.buildings?.[c.targetSlot];
    const type = buildingById(built?.typeId);
    const inc = type ? salePrice(type, built?.level ?? 1, state?.price ?? 1) : 6;
    drawPriceTag(ctx, c.x + 26, c.y - 16 - rise + bob, `+$${Math.max(1, Math.round(inc))}`);
  }
  // Coin sparkles above the busiest slot.
  const queueCounts = {};
  for (const c of crowd) {
    if (c && c.phase === 'queuing' && Number.isInteger(c.targetSlot)) queueCounts[c.targetSlot] = (queueCounts[c.targetSlot] || 0) + 1;
  }
  let busySlot = -1;
  for (const slot of Object.keys(queueCounts)) {
    if (busySlot < 0 || queueCounts[slot] > queueCounts[busySlot]) busySlot = Number(slot);
  }
  const busyRect = RECTS[busySlot];
  if (busyRect) {
    const bx = busyRect.x + busyRect.width / 2, by = busyRect.y;
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const sy = by - 20 - i * 18 + Math.sin((timeMs || 0) / 320 + i * 1.4) * 4;
      ctx.beginPath(); ctx.arc(bx + (i - 1) * 12, sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c14e';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#c9971f';
      ctx.stroke();
    }
    ctx.restore();
  }
  if (crowd.length > 0) {
    ctx.save();
    for (let i = 0; i < 3 && i < crowd.length; i += 1) {
      const cxp = (crowd[i]?.x ?? 0) + 18;
      const cyp = (crowd[i]?.y ?? 0) - 26 + Math.sin((timeMs || 0) / 300 + i) * 3;
      ctx.beginPath(); ctx.arc(cxp, cyp, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c14e';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#c9971f';
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const person of state?.staff ?? []) {
    const r = person?.slot != null ? RECTS[person.slot] : null;
    try { drawStaff(ctx, r ? { ...person, x: r.x + r.width - 22, y: r.y + r.height - 18 } : person, timeMs); } catch { /* skip this one */ }
  }
  try {
    drawParticles(ctx, [...(field?.particles ?? state?.particles ?? []), ...(field?.floats ?? state?.floats ?? []).map((f) => ({ ...f, kind: 'float' }))]);
  } catch { /* skip this one */ }
  syncLogDots(state);
}
