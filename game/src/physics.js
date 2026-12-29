// Serut Es physics: a curling stone on pebbled ice.
// Coordinates are canvas pixels. The sheet runs left (hack) to right (house).
export const SHEET = {
  left: 64, right: 1216, top: 148, bottom: 636,
  hackX: 168, centreY: 392,
  houseX: 1028, houseY: 392, houseR: 148,
  hogX: 392, teeX: 1028, backX: 1176,
  stoneR: 17,
};
export const FRICTION = 62;          // px/s^2 deceleration on unswept ice
export const SWEPT_FRICTION = 38;    // while the brushes are working ahead of it
export const RESTITUTION = 0.92;     // granite on granite is lively

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28,
           moving: false, out: false, id: Math.random().toString(36).slice(2, 8) };
}
export const speed = (s) => Math.hypot(s.vx, s.vy);
export const distToButton = (s) => Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);

// Advance one stone dt seconds. sweep is 0..1 brush intensity just ahead of it.
// Curl: the turning stone bites harder as it slows, so the sideways bend grows late.
export function stepStone(s, dt, sweep = 0) {
  const v = speed(s);
  if (v <= 0) { s.moving = false; return; }
  const ux = s.vx / v, uy = s.vy / v;
  const friction = FRICTION + (SWEPT_FRICTION - FRICTION) * sweep;
  const curl = s.spin * (1700 / (v + 90)) * (1 - 0.55 * sweep); // px/s^2 sideways
  s.vx += (-ux * friction + -uy * curl) * dt;
  s.vy += (-uy * friction + ux * curl) * dt;
  const nv = speed(s);
  if (nv < 4 || (s.vx * ux + s.vy * uy) <= 0) {
    s.vx = 0; s.vy = 0; s.moving = false; return;
  }
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.angle += s.spin * dt * 1.6;
  s.moving = true;
}

// Equal-mass elastic collision with a little energy loss; returns impact speed.
export function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
  if (d === 0 || d >= min) return 0;
  const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const impulse = rel * (1 + RESTITUTION) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  // A struck stone keeps a whisper of the striker's turn.
  b.spin += a.spin * 0.25; a.spin *= 0.55;
  a.moving = speed(a) > 4; b.moving = speed(b) > 4;
  return rel;
}

export function outOfPlay(s) {
  if (s.y < SHEET.top - 6 || s.y > SHEET.bottom + 6) return true;      // side lines
  if (s.x - SHEET.stoneR > SHEET.backX) return true;                    // through the house
  if (s.x < SHEET.left - 30) return true;
  return false;
}

// Hog-line rule: a delivered stone that stops short of the far hog line and
// touched nothing is removed. touched=true once it has made contact.
export function hogViolation(s, touched) {
  return !touched && s.x + SHEET.stoneR < SHEET.hogX;
}

// End scoring: only the team with the stone nearest the button scores, one
// point for each of its stones nearer than the opponent's best, inside the house.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR);
  if (!live.length) return { team: null, points: 0, counting: [] };
  const sorted = [...live].sort((a, b) => distToButton(a) - distToButton(b));
  const winner = sorted[0].team;
  const counting = [];
  for (const s of sorted) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery without touching live state: used for the dotted aim
// preview and by the AI to sanity-check its chosen weight.
export function simulatePath(x, y, angle, power, spin, others = []) {
  const ghost = makeStone('ghost', x, y);
  const v = 90 + power * 4.3;
  ghost.vx = Math.cos(angle) * v; ghost.vy = Math.sin(angle) * v; ghost.spin = spin;
  const clones = others.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0 }));
  const points = [{ x, y }];
  let hit = null;
  for (let i = 0; i < 900; i++) {
    stepStone(ghost, 1 / 60, 0);
    for (const c of clones) {
      if (collide(ghost, c) > 0 && !hit) hit = c;
      stepStone(c, 1 / 60, 0);
    }
    if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (!ghost.moving || outOfPlay(ghost)) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y }, hit };
}
