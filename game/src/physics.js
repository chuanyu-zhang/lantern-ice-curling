// Stone physics: ice friction, curl from rotation, sweeping, collisions.
import { FRICTION, SWEEP_FRICTION, CURL, RESTITUTION, STONE_R, SHEET, BACK_X, HOG_X } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, thrown: false, trail: [] };
}

export function launch(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.thrown = true;
}

const speedOf = (s) => Math.hypot(s.vx, s.vy);

// Advance every moving stone by dt seconds. `sweeping` is true while the
// player brushes in front of the delivered stone.
export function stepStones(stones, delivered, sweeping, dt, onHit) {
  const sub = 4;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.moving || s.out) continue;
      const v = speedOf(s);
      if (v < 4) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const ux = s.vx / v, uy = s.vy / v;
      const brushed = sweeping && s === delivered;
      // Friction slows the stone along its line of travel.
      const drag = FRICTION * (brushed ? SWEEP_FRICTION : 1);
      let nv = Math.max(0, v - drag * h);
      // Curl: rotation pulls the stone sideways, harder as it slows —
      // that late bend is the whole soul of the sport. Sweeping straightens it.
      const bend = s.spin * CURL * (150 / Math.max(v, 110)) * (brushed ? 0.45 : 1);
      s.vx = ux * nv + (-uy) * bend * h;
      s.vy = uy * nv + (ux) * bend * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      if (brushed && Math.random() < 0.85) {
        s.trail.push({ x: s.x + ux * 26, y: s.y + uy * 26, life: 1 });
        if (s.trail.length > 90) s.trail.shift();
      }
    }
    collide(stones, onHit);
  }
  for (const s of stones) for (const p of s.trail) p.life -= dt * 0.25;
  for (const s of stones) s.trail = s.trail.filter((p) => p.life > 0);
}

function collide(stones, onHit) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = (rel * (1 + RESTITUTION)) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) > 4; b.moving = speedOf(b) > 4;
      if (onHit) onHit(Math.min(1, rel / 420));
    }
  }
}

// After everything stops: stones off the sheet or past the back line are
// removed, and a delivered stone that never crossed the hog line (and hit
// nothing) is taken off, as in a real end.
export function settleStones(stones, delivered, touched) {
  for (const s of stones) {
    if (s.out) continue;
    if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6 || s.x > BACK_X + STONE_R) s.out = true;
  }
  if (delivered && !delivered.out && !touched && delivered.x < HOG_X) delivered.out = true;
  return stones.filter((s) => !s.out);
}

export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);
