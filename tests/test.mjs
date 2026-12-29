// Physics checks: draw weight reaches the house, sweeping carries farther,
// curl bends the line, collisions transfer momentum, scoring counts right.
import { SHEET, makeStone, simulatePath, scoreEnd, collide, stepStone, speed } from '../game/src/physics.js';
import { chooseShot } from '../game/src/ai.js';
let failures = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (!ok) failures++; };

const draw = simulatePath(SHEET.hackX, SHEET.centreY, 0, 55, 0, []);
check('draw weight stops in the house', Math.abs(draw.rest.x - SHEET.houseX) < 90);
const light = simulatePath(SHEET.hackX, SHEET.centreY, 0, 15, 0, []);
check('light stone hogs', light.rest.x < SHEET.hogX);
const curled = simulatePath(SHEET.hackX, SHEET.centreY, 0, 55, 1.2, []);
check('out-turn curls sideways', Math.abs(curled.rest.y - SHEET.centreY) > 25);

function slideDistance(sweep) {
  const s = makeStone('merah', SHEET.hackX, SHEET.centreY);
  s.vx = 330; s.moving = true;
  for (let i = 0; i < 60 * 12 && s.moving; i++) stepStone(s, 1 / 60, sweep);
  return s.x;
}
check('sweeping carries the stone farther', slideDistance(1) > slideDistance(0) + 120);

const a = makeStone('merah', 900, 392); a.vx = 300; a.moving = true;
const b = makeStone('langit', 930, 392);
const impact = collide(a, b);
check('takeout transfers momentum', impact > 100 && speed(b) > 200 && speed(a) < 60);

const stones = [makeStone('merah', 1020, 390), makeStone('merah', 1000, 420),
                makeStone('langit', 960, 392), makeStone('langit', 700, 392)];
const result = scoreEnd(stones);
check('scoring counts only nearer stones', result.team === 'merah' && result.points === 2);
check('blank end scores nobody', scoreEnd([makeStone('merah', 600, 392)]).points === 0);

const shot = chooseShot({ stones, thrown: 10, end: 3, endsTotal: 4,
  score: { merah: 4, langit: 3 }, difficulty: 1 });
check('AI picks a legal shot', shot.power > 0 && shot.power <= 100 && Math.abs(shot.angle) < 0.3);
console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
process.exit(failures ? 1 : 0);
