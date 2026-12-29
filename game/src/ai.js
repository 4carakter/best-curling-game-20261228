// The Langit skip: reads the house, picks a call (draw, guard, freeze,
// takeout, peel), then delivers it with human error scaled by difficulty.
import { SHEET, distToButton, scoreEnd, simulatePath } from './physics.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Power (0..100) whose unswept stone just reaches x, from the hack.
function powerForX(x) {
  const d = Math.max(60, x - SHEET.hackX);
  const v = Math.sqrt(2 * 62 * d);           // v^2 = 2 * friction * distance
  return clamp((v - 90) / 4.3, 8, 100);
}
// Aim angle that lands a stone near (tx, ty) after its curl, found by trying
// a small fan of angles through the same simulator the preview uses.
function aimAt(tx, ty, power, spin, stones) {
  let best = Math.atan2(ty - SHEET.centreY, tx - SHEET.hackX), bestErr = 1e9;
  for (let i = -14; i <= 14; i++) {
    const angle = best + i * 0.0045;
    const { rest } = simulatePath(SHEET.hackX, SHEET.centreY, angle, power, spin, stones);
    const err = Math.hypot(rest.x - tx, rest.y - ty);
    if (err < bestErr) { bestErr = err; best = angle; }
  }
  return best;
}

export function chooseShot(state) {
  const { stones, thrown, endsTotal, end, score } = state;
  const mine = stones.filter((s) => !s.out && s.team === 'langit');
  const theirs = stones.filter((s) => !s.out && s.team === 'merah');
  const inHouse = (list) => list.filter((s) => distToButton(s) <= SHEET.houseR + SHEET.stoneR);
  const shotStone = [...inHouse(theirs)].sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = [...inHouse(mine)].sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = thrown >= 15;
  const lateMatch = end >= endsTotal && score.langit <= score.merah;
  const jitter = (amount) => (Math.random() * 2 - 1) * amount;
  const errScale = [1.9, 1.15, 0.62][state.difficulty] ?? 1.15;

  let call, tx, ty, power, spin = Math.random() < 0.5 ? -1 : 1;
  const guards = theirs.filter((s) => s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR - 10
    && Math.abs(s.y - SHEET.centreY) < 70);

  if (shotStone && (lastStone || distToButton(shotStone) < 52 || lateMatch)) {
    // Takeout: hit the counting stone full enough to roll out ourselves too.
    call = 'Takeout!';
    tx = shotStone.x; ty = shotStone.y;
    power = powerForX(shotStone.x + 260);
    spin = shotStone.y > SHEET.centreY ? -0.7 : 0.7;
  } else if (shotStone && myBest && distToButton(myBest) < distToButton(shotStone) + 46 && thrown > 7) {
    // Freeze onto their shot stone and steal the count.
    call = 'Freeze draw';
    tx = shotStone.x - 36; ty = shotStone.y;
    power = powerForX(tx);
  } else if (myBest && !shotStone && thrown < 9 && guards.length === 0) {
    // We are counting: put a guard in front of the house.
    call = 'Centre guard';
    tx = SHEET.houseX - SHEET.houseR - 96; ty = SHEET.centreY + jitter(16);
    power = powerForX(tx);
  } else if (guards.length && thrown > 9 && shotStone) {
    call = 'Peel the guard';
    tx = guards[0].x; ty = guards[0].y;
    power = powerForX(guards[0].x + 300);
  } else {
    // Plain draw, tucked behind any guard we own, offset from the button a touch.
    call = thrown < 4 ? 'Draw to the house' : 'Draw for shot';
    const side = myBest ? Math.sign(myBest.y - SHEET.centreY || 1) : (Math.random() < 0.5 ? -1 : 1);
    tx = SHEET.houseX + jitter(26); ty = SHEET.centreY + side * (18 + Math.random() * 34);
    if (shotStone) { tx = shotStone.x - 8; ty = shotStone.y + (shotStone.y > SHEET.centreY ? -30 : 30); }
    power = powerForX(tx + 14);
  }

  power = clamp(power + jitter(3.4 * errScale), 6, 100);
  const angle = aimAt(tx, ty, power, spin, stones) + jitter(0.0062 * errScale);
  return { call, angle, power, spin: spin + jitter(0.22 * errScale) };
}
