// Serut Es — Tropical Curling Club. A complete curling match: 4 ends, eight
// stones a side per end, hammer, hog-line and back-line rules, sweeping that
// really changes the ice, granite collisions, and a skip AI that calls draws,
// guards, freezes, peels and takeouts. Merah (you) vs Langit (the AI).
import { SHEET, makeStone, stepStone, collide, outOfPlay, hogViolation, scoreEnd, simulatePath, speed } from './physics.js';
import { chooseShot } from './ai.js';
import { draw } from './render.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const params = new URLSearchParams(location.search);

const st = {
  mode: 'title', paused: false, showHelp: false, difficulty: 1,
  endsTotal: 4, end: 1, stones: [], delivering: null, thrown: 0,
  turnTeam: 'merah', hammer: 'langit', score: { merah: 0, langit: 0 }, endScores: [],
  aimAngle: 0, power: 52, spin: 0, charging: false, chargeDir: 1,
  preview: null, target: { x: SHEET.houseX, y: SHEET.centreY },
  message: '', submessage: '', messageColor: '#f3d9a4', messageUntil: 0,
  trail: [], particles: [], sweepMeter: 0, hint: '', counting: [],
  aiTimer: 0, touched: false, mouse: { x: 900, y: 392, down: false },
  keys: {}, sweepHeld: false, endTimer: 0, lastSweepSound: 0,
};

function say(title, sub = '', seconds = 2.2, color = '#f3d9a4') {
  st.message = title; st.submessage = sub; st.messageColor = color;
  st.messageUntil = performance.now() + seconds * 1000;
}
function newMatch() {
  st.end = 1; st.score = { merah: 0, langit: 0 }; st.endScores = [];
  st.hammer = Math.random() < 0.5 ? 'merah' : 'langit';
  startEnd();
  say('END 1', st.hammer === 'merah' ? 'You hold the hammer — you throw last' : 'Langit holds the hammer', 2.6);
}
function startEnd() {
  st.stones = []; st.delivering = null; st.thrown = 0; st.counting = [];
  st.turnTeam = st.hammer === 'merah' ? 'langit' : 'merah'; // non-hammer throws first
  st.trail = []; st.particles = []; st.sweepMeter = 0;
  beginTurn();
}
function beginTurn() {
  st.power = 52; st.spin = 0; st.charging = false; st.touched = false;
  if (st.turnTeam === 'merah') {
    st.mode = 'aim';
    st.hint = 'Aim, hold SPACE, release!';
    updatePreview();
  } else {
    st.mode = 'aiThink'; st.aiTimer = 1.15;
    st.hint = 'Langit skip is reading the house…';
  }
}
function updatePreview() {
  st.preview = simulatePath(SHEET.hackX, SHEET.centreY, st.aimAngle, st.power, st.spin, st.stones);
  st.target = { x: clamp(st.preview.rest.x, SHEET.left + 40, SHEET.right - 30), y: clamp(st.preview.rest.y, SHEET.top + 36, SHEET.bottom - 10) };
}
function deliver(team, angle, power, spin) {
  const s = makeStone(team, SHEET.hackX, SHEET.centreY);
  const v = 90 + power * 4.3;
  s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v; s.spin = spin; s.moving = true;
  st.delivering = s; st.mode = 'sliding'; st.touched = false; st.sweepMeter = 0;
  st.hint = team === 'merah' ? 'Hold mouse / mash S — SWEEP!' : 'Langit sweepers at work…';
  sfx.ensure(); sfx.release();
}
function finishDelivery() {
  const s = st.delivering; st.delivering = null; sfx.stopSlide();
  if (s && !s.out) {
    if (hogViolation(s, st.touched)) {
      say('HOGGED!', 'Short of the hog line — stone removed', 1.8, '#ff9d8a');
    } else {
      st.stones.push(s);
    }
  }
  for (const other of st.stones) if (outOfPlay(other)) other.out = true;
  st.stones = st.stones.filter((x) => !x.out);
  st.thrown++;
  const live = scoreEnd(st.stones);
  st.counting = live.counting;
  if (st.thrown >= 16) { finishEnd(); return; }
  st.turnTeam = st.turnTeam === 'merah' ? 'langit' : 'merah';
  beginTurn();
}
function finishEnd() {
  const result = scoreEnd(st.stones);
  st.counting = result.counting;
  const gained = { merah: 0, langit: 0 };
  if (result.team) { gained[result.team] = result.points; st.score[result.team] += result.points; }
  st.endScores.push(gained);
  st.mode = 'endScore'; st.endTimer = 3.4;
  if (!result.team) say(`END ${st.end} BLANKED`, 'No stone in the house — hammer stays put', 3.2);
  else say(`${result.team === 'merah' ? 'MERAH' : 'LANGIT'} SCORES ${result.points}`,
    `End ${st.end} done · match ${st.score.merah} – ${st.score.langit}`, 3.2,
    result.team === 'merah' ? '#ffb59d' : '#a8d2ff');
  sfx.score(result.team === 'merah');
  if (result.team) st.hammer = result.team === 'merah' ? 'langit' : 'merah';
  st.hint = 'Counting stones ringed in gold';
}
function nextAfterEnd() {
  if (st.end >= st.endsTotal) {
    // Extra end on a tie, like a real club final.
    if (st.score.merah === st.score.langit) {
      st.endsTotal++; st.end++;
      say('TIED — EXTRA END!', 'One more end decides the cup', 2.6, '#ffd23d');
      startEnd(); return;
    }
    st.mode = 'matchEnd'; st.message = ''; st.hint = 'Enter — rematch';
    sfx.score(st.score.merah > st.score.langit);
    return;
  }
  st.end++; startEnd();
  say(`END ${st.end}`, st.hammer === 'merah' ? 'Your hammer — you throw last' : 'Langit hammer — they throw last', 2.2);
}

// ---- simulation step -------------------------------------------------------
function step(dt, now) {
  if (st.message && now > st.messageUntil && st.mode !== 'endScore') st.message = '';
  for (const tr of st.trail) tr.life -= dt * 0.35;
  st.trail = st.trail.filter((tr) => tr.life > 0);
  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; p.life -= dt * 1.6; }
  st.particles = st.particles.filter((p) => p.life > 0);
  if (st.paused || st.showHelp) return;

  if (st.mode === 'aim' && st.charging) {
    st.power += st.chargeDir * dt * 78;
    if (st.power >= 100) { st.power = 100; st.chargeDir = -1; }
    if (st.power <= 4) { st.power = 4; st.chargeDir = 1; }
    updatePreview();
  }
  if (st.mode === 'aiThink') {
    st.aiTimer -= dt;
    if (st.aiTimer <= 0) {
      const shot = chooseShot(st);
      say(`Langit calls: ${shot.call}`, '', 1.5, '#a8d2ff');
      st.power = shot.power; st.spin = shot.spin;
      deliver('langit', shot.angle, shot.power, shot.spin);
    }
  }
  if (st.mode === 'endScore') {
    st.endTimer -= dt;
    if (st.endTimer <= 0) nextAfterEnd();
  }
  if (st.mode !== 'sliding' || !st.delivering) { sfx.slide(0); return; }

  // Sweeping: the player brushes for Merah; Langit's pair works on its own,
  // harder when the stone looks light. Intensity feeds the ice friction.
  const s = st.delivering;
  let sweep = 0;
  if (s.team === 'merah') {
    if (st.mouse.down || st.keys['s'] || st.keys['arrowdown']) sweep = 1;
    st.sweepMeter += ((sweep ? 1 : 0) - st.sweepMeter) * Math.min(1, dt * 7);
    sweep = st.sweepMeter;
  } else {
    const want = speed(s) < 210 && s.x < SHEET.houseX - 60 ? 0.85 : 0.3;
    st.sweepMeter += (want - st.sweepMeter) * Math.min(1, dt * 4);
    sweep = st.sweepMeter;
  }
  if (sweep > 0.3 && speed(s) > 30) {
    // Frosty brush trail just ahead of the stone, plus kicked-up ice crystals.
    const ahead = 34, px = s.x + ahead, spread = 30;
    st.trail.push({ x1: px, y1: s.y - spread, x2: px - 16, y2: s.y - spread + 8, life: 1, width: 7 });
    st.trail.push({ x1: px, y1: s.y + spread, x2: px - 16, y2: s.y + spread - 8, life: 1, width: 7 });
    if (st.trail.length > 260) st.trail.splice(0, st.trail.length - 260);
    for (let i = 0; i < 3; i++) st.particles.push({
      x: px + Math.random() * 14, y: s.y + (Math.random() * 2 - 1) * 34,
      vx: -30 - Math.random() * 60, vy: (Math.random() * 2 - 1) * 46,
      r: 1.2 + Math.random() * 2.2, life: 0.7,
    });
    if (now - st.lastSweepSound > 240) { st.lastSweepSound = now; sfx.swish(sweep); }
  }
  const sub = 4, h = dt / sub;
  for (let i = 0; i < sub; i++) {
    stepStone(s, h, sweep);
    for (const other of st.stones) {
      const impact = collide(s, other);
      if (impact > 0) { st.touched = true; if (impact > 26) sfx.clack(clamp(impact / 320, 0.1, 1)); }
    }
    for (let a = 0; a < st.stones.length; a++) {
      stepStone(st.stones[a], h, 0);
      for (let b = a + 1; b < st.stones.length; b++) {
        const impact = collide(st.stones[a], st.stones[b]);
        if (impact > 24) sfx.clack(clamp(impact / 360, 0.08, 0.8));
      }
    }
  }
  sfx.slide(clamp(speed(s) / 420, 0, 1));
  const allStopped = !s.moving && st.stones.every((x) => !x.moving);
  if (outOfPlay(s)) { s.out = true; if (st.stones.every((x) => !x.moving)) finishDelivery(); }
  else if (allStopped) finishDelivery();
}

// ---- input -----------------------------------------------------------------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * canvas.width / rect.width,
           y: (event.clientY - rect.top) * canvas.height / rect.height };
}
canvas.addEventListener('mousemove', (e) => {
  st.mouse = { ...canvasPos(e), down: st.mouse.down };
  if (st.mode === 'aim') {
    st.aimAngle = clamp(Math.atan2(st.mouse.y - SHEET.centreY, Math.max(60, st.mouse.x - SHEET.hackX)), -0.24, 0.24);
    updatePreview();
  }
});
canvas.addEventListener('mousedown', (e) => {
  sfx.ensure(); st.mouse.down = true;
  if (st.mode === 'title') { newMatch(); return; }
  if (st.mode === 'matchEnd') { newMatch(); return; }
  if (st.mode === 'aim') { st.charging = true; st.chargeDir = 1; if (st.power > 96) st.power = 20; }
});
window.addEventListener('mouseup', () => {
  st.mouse.down = false;
  if (st.mode === 'aim' && st.charging) { st.charging = false; deliver('merah', st.aimAngle, st.power, st.spin); }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  st.keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  sfx.ensure();
  if (k === 'm') { say(sfx.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '', 1); return; }
  if (k === 'h') { st.showHelp = !st.showHelp; return; }
  if (k === 'p' || k === 'escape') { st.paused = !st.paused; return; }
  if (st.mode === 'title') {
    if (k === '1' || k === '2' || k === '3') { st.difficulty = Number(k) - 1; sfx.ui(); }
    if (k === 'enter' || k === ' ') newMatch();
    return;
  }
  if (st.mode === 'matchEnd' && (k === 'enter' || k === ' ')) { newMatch(); return; }
  if (k === 'r') { newMatch(); return; }
  if (st.mode !== 'aim') return;
  if (k === 'arrowleft' || k === 'arrowright') {
    st.aimAngle = clamp(st.aimAngle + (k === 'arrowleft' ? -0.0035 : 0.0035), -0.24, 0.24); updatePreview();
  }
  if (k === 'q' || k === 'a') { st.spin = clamp(st.spin - 0.34, -1.7, 1.7); updatePreview(); sfx.ui(); }
  if (k === 'e' || k === 'd') { st.spin = clamp(st.spin + 0.34, -1.7, 1.7); updatePreview(); sfx.ui(); }
  if (k === 'arrowup') { st.power = clamp(st.power + 2, 4, 100); updatePreview(); }
  if (k === ' ' && !st.charging) { st.charging = true; st.chargeDir = 1; if (st.power > 96) st.power = 20; }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase(); st.keys[k] = false;
  if (k === ' ' && st.mode === 'aim' && st.charging) {
    st.charging = false; deliver('merah', st.aimAngle, st.power, st.spin);
  }
});

// ---- staged scenes for screenshots (?shot=...) — real game state, real render
function stage(name) {
  const put = (team, x, y, angle = 0) => { const s = makeStone(team, x, y); s.angle = angle; st.stones.push(s); return s; };
  st.end = 3; st.score = { merah: 4, langit: 3 };
  st.endScores = [{ merah: 2, langit: 0 }, { merah: 0, langit: 3 }];
  st.hammer = 'merah';
  if (name === 'title') { st.mode = 'title'; st.end = 1; st.score = { merah: 0, langit: 0 }; st.endScores = []; st.hint = 'Enter — play'; return; }
  // A believable late-end house: guards, counters from both teams.
  put('langit', 824, 296, 0.4); put('merah', 862, 438, 1.2);
  put('merah', 986, 356, 0.2); put('langit', 1052, 330, 2.1);
  put('langit', 1002, 428, 0.9); put('merah', 1096, 424, 1.7);
  put('langit', 928, 322, 0.1); put('merah', 1034, 398, 2.6);
  st.thrown = 11;
  if (name === 'aim') {
    st.mode = 'aim'; st.turnTeam = 'merah'; st.power = 57; st.spin = 0.68;
    st.aimAngle = -0.034; st.hint = 'Aim, hold SPACE, release!';
    say('YOUR HAMMER STONE', 'Draw inside Langit’s counter to score two', 60, '#ffb59d');
    updatePreview();
  } else if (name === 'sweep') {
    st.mode = 'sliding'; st.turnTeam = 'merah'; st.power = 63; st.spin = 0.68;
    const s = makeStone('merah', 648, 366); s.vx = 265; s.vy = 14; s.spin = 0.68; s.moving = true;
    st.delivering = s; st.sweepMeter = 0.92; st.hint = 'Hold mouse / mash S — SWEEP!';
    for (let i = 0; i < 46; i++) {
      const x = 648 - i * 9;
      st.trail.push({ x1: x + 34, y1: 366 - 30 + Math.sin(i) * 3, x2: x + 18, y2: 366 - 22, life: 1 - i / 60, width: 7 });
      st.trail.push({ x1: x + 34, y1: 366 + 30 - Math.cos(i) * 3, x2: x + 18, y2: 366 + 22, life: 1 - i / 60, width: 7 });
      st.particles.push({ x: x + 40 + Math.random() * 20, y: 366 + (Math.random() * 2 - 1) * 36,
        vx: -40, vy: 0, r: 1.6 + Math.random() * 2, life: 0.8 });
    }
    say('SWEEP! SWEEP!', 'Brushes down — carry it past the guard', 60, '#a8ecff');
  } else if (name === 'score') {
    st.mode = 'endScore'; st.thrown = 16; st.endTimer = 60;
    put('merah', 1018, 382, 0.7);
    const result = scoreEnd(st.stones); st.counting = result.counting;
    st.hint = 'Counting stones ringed in gold';
    say('MERAH SCORES 2', 'End 3 done · match 4 – 3 · hammer to Langit', 60, '#ffb59d');
  }
}
const shot = params.get('shot');
if (shot) stage(shot); else { st.mode = 'title'; st.hint = 'Enter — play'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!shot) step(dt, now);
  draw(ctx, st, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
