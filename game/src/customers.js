// Customer agents: demand, queues, serves, walk-outs. No DOM.

import { COLORS, DEMAND, ECONOMY, PLAZA, buildingById, slotRects } from './config.js';
import { buildingServeTime, listedPrice, openBuildings, recordSale, recordWalkout } from './state.js';

const WALK = 92;
const GAP = 22;

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function spot(rects, index, place) {
  const slot = rects[index];
  return { x: slot.x + slot.width * 0.5, y: slot.y + slot.height + 16 + place * GAP };
}

export function createCustomerField(state, rng) {
  const rects = slotRects();
  const customers = state.customers;
  const particles = state.particles;
  const floats = state.floats;
  let spawnAcc = 0;

  function burst(x, y, text, good) {
    particles.push({ x, y, vx: (rng() - 0.5) * 36, vy: -42 - rng() * 24, life: 0.7, max: 0.7, kind: 'coin' });
    floats.push({ x, y: y - 12, text, life: 1.1, max: 1.1, good });
  }

  function spawn(next, onEvent) {
    const open = openBuildings(next);
    if (open.length === 0 || customers.length >= 28) return;
    let total = 0;
    const weights = [];
    for (const index of open) {
      const built = next.buildings[index];
      const queued = customers.filter((c) => c.targetSlot === index && c.phase !== 'leaving').length;
      const w = Math.max(0.15, buildingById(built.typeId).income * (1.4 - next.price * 0.35) / (1 + queued * 0.85));
      weights.push(w);
      total += w;
    }
    let roll = rng() * total;
    let slot = open[0];
    for (let i = 0; i < open.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) {
        slot = open[i];
        break;
      }
    }
    const built = next.buildings[slot];
    const over = listedPrice(next, built) / buildingById(built.typeId).income - ECONOMY.walkoutPrice;
    const side = rng() < 0.5 ? -1 : 1;
    const person = {
      id: next.nextId,
      x: side < 0 ? PLAZA.x - 24 : PLAZA.x + PLAZA.width + 24,
      y: spot(rects, slot, 0).y,
      side,
      targetSlot: slot,
      phase: 'arriving',
      patience: ECONOMY.patience + (rng() - 0.5) * 2 * ECONOMY.patienceSpread,
      mood: 0.7,
      color: pick(rng, COLORS.shirt),
      skin: pick(rng, COLORS.skin),
      hair: pick(rng, COLORS.hair),
      shape: Math.floor(rng() * 3),
      walkPhase: rng() * Math.PI * 2,
      bubble: null,
      serveLeft: 0,
    };
    next.nextId += 1;
    customers.push(person);
    if (over > 0 && rng() < Math.min(0.72, over * 0.85)) {
      person.phase = 'leaving';
      person.mood = 0.15;
      recordWalkout(next);
      onEvent?.({ type: 'walkout', x: person.x, y: person.y });
    }
  }

  function finishSale(next, person, onEvent) {
    const built = next.buildings[person.targetSlot];
    if (!built) {
      person.phase = 'leaving';
      return;
    }
    const price = listedPrice(next, built);
    const fair = Math.max(0, 1.2 - next.price);
    const sat = Math.min(1, 0.42 + person.mood * 0.4 + fair * 0.18);
    const tipRoll = ECONOMY.tipChance * (0.6 + next.reputation / 5) * (0.7 + fair);
    const tip = rng() < tipRoll ? price * ECONOMY.tipShare * (0.8 + next.reputation / 10) : 0;
    recordSale(next, price, tip, sat);
    person.mood = sat;
    person.phase = 'leaving';
    person.bubble = null;
    built.serving = false;
    built.serveLeft = 0;
    burst(person.x, person.y, `+$${(price + tip).toFixed(2)}`, true);
    onEvent?.({ type: 'sale', x: person.x, y: person.y, amount: price + tip });
  }

  function update(next, dt, onEvent) {
    if (next.phase === 'play' && next.speed > 0 && !next.paused) {
      spawnAcc += DEMAND.baseRate * DEMAND.reputationMul(next.reputation) * next.weather.demand
        * DEMAND.priceMul(next.price) * DEMAND.dayPart(next.hour) * dt;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        spawn(next, onEvent);
      }
    }
    for (let i = customers.length - 1; i >= 0; i -= 1) {
      const person = customers[i];
      const built = next.buildings[person.targetSlot];
      person.walkPhase += dt * 7;
      if (!built && person.phase !== 'leaving') person.phase = 'leaving';
      if (person.phase === 'arriving' && built) {
        const queued = customers.filter((c) => c.targetSlot === person.targetSlot && c !== person && c.phase !== 'leaving' && c.phase !== 'arriving').length;
        const dest = spot(rects, person.targetSlot, queued);
        const dx = dest.x - person.x;
        const dy = dest.y - person.y;
        const dist = Math.hypot(dx, dy) || 1;
        person.x += (dx / dist) * Math.min(dist, WALK * dt);
        person.y += (dy / dist) * Math.min(dist, WALK * dt);
        if (dist < 4) person.phase = 'queuing';
      } else if (person.phase === 'queuing' && built) {
        const ahead = customers.filter((c) => c.targetSlot === person.targetSlot && (c.phase === 'ordering' || (c.phase === 'queuing' && c.id < person.id))).length;
        const dest = spot(rects, person.targetSlot, ahead);
        person.x += (dest.x - person.x) * Math.min(1, dt * 6);
        person.y += (dest.y - person.y) * Math.min(1, dt * 6);
        person.patience -= dt * (1 + Math.max(0, next.price - 1) * 0.8);
        person.mood = Math.max(0.05, person.patience / ECONOMY.patience);
        if (ahead === 0 && !built.serving) {
          person.phase = 'ordering';
          person.bubble = 'order';
          person.serveLeft = buildingServeTime(next, built);
          built.serving = true;
          built.serveLeft = person.serveLeft;
        } else if (person.patience <= 0) {
          person.phase = 'leaving';
          person.mood = 0.1;
          recordWalkout(next);
          burst(person.x, person.y, 'left', false);
          onEvent?.({ type: 'walkout', x: person.x, y: person.y });
        }
      } else if (person.phase === 'ordering' && built) {
        person.serveLeft -= dt;
        built.serveLeft = Math.max(0, person.serveLeft);
        if (person.serveLeft <= 0) finishSale(next, person, onEvent);
      } else if (person.phase === 'leaving') {
        person.x += person.side * WALK * 1.15 * dt;
        if (person.x < PLAZA.x - 40 || person.x > PLAZA.x + PLAZA.width + 40) person.phase = 'gone';
      }
      if (person.phase === 'gone') customers.splice(i, 1);
    }
    for (let index = 0; index < next.buildings.length; index += 1) {
      const built = next.buildings[index];
      if (built) built.queue = customers.filter((c) => c.targetSlot === index && c.phase !== 'leaving' && c.phase !== 'gone').length;
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 70 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.life -= dt;
      f.y -= 22 * dt;
      if (f.life <= 0) floats.splice(i, 1);
    }
  }

  return { customers, particles, floats, update };
}
