// Serut Es rendering: a warm timber hall around a teal sheet. Everything is
// drawn with canvas paths — batik-style border, paper lanterns, pebbled ice,
// granite stones, sweepers and their frosty brush trail. No image assets.
import { SHEET, distToButton } from './physics.js';

export const TEAMS = {
  merah: { name: 'MERAH', label: 'Merah (you)', main: '#d93a2b', dark: '#8f1f14', light: '#ff8a70' },
  langit: { name: 'LANGIT', label: 'Langit (AI)', main: '#1f6fd6', dark: '#123f7d', light: '#7db8ff' },
};
const W = 1280, H = 720;
// Deterministic pebble speckle so the ice does not shimmer between frames.
const PEBBLES = [];
{ let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) PEBBLES.push({ x: SHEET.left + rnd() * (SHEET.right - SHEET.left),
    y: SHEET.top + rnd() * (SHEET.bottom - SHEET.top), r: 0.8 + rnd() * 1.9, a: 0.05 + rnd() * 0.13 }); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}

function drawHall(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3a2417'); g.addColorStop(0.55, '#55331d'); g.addColorStop(1, '#2c1a0f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 86) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 30, H); ctx.stroke(); }
  // Batik-style diamond border along the top of the hall.
  for (let x = 24; x < W; x += 48) {
    ctx.save(); ctx.translate(x, 18); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = (x / 48) % 2 ? '#c98a2d' : '#7a4a1c'; ctx.fillRect(-7, -7, 14, 14);
    ctx.fillStyle = '#f3d9a4'; ctx.fillRect(-2.5, -2.5, 5, 5); ctx.restore();
  }
  // Paper lanterns swaying gently.
  for (const [lx, hue] of [[150, '#e4572e'], [430, '#f2b33d'], [710, '#e4572e'], [990, '#f2b33d'], [1180, '#e4572e']]) {
    const sway = Math.sin(t * 0.7 + lx) * 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 30); ctx.lineTo(lx + sway, 58); ctx.stroke();
    const lg = ctx.createRadialGradient(lx + sway, 76, 4, lx + sway, 76, 34);
    lg.addColorStop(0, '#fff3cf'); lg.addColorStop(0.45, hue); lg.addColorStop(1, 'rgba(120,40,10,0.9)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(lx + sway, 76, 21, 17, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,5,0.5)'; ctx.lineWidth = 1;
    for (const off of [-12, -6, 0, 6, 12]) { ctx.beginPath(); ctx.ellipse(lx + sway, 76, Math.abs(off) + 4, 17, 0, 0, 6.29); ctx.stroke(); }
  }
}

function drawSheet(ctx) {
  const { left, right, top, bottom } = SHEET;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(ctx, left - 8, top - 6, right - left + 16, bottom - top + 18, 26); ctx.fill();
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#dff3f2'); ice.addColorStop(0.5, '#bfe6e8'); ice.addColorStop(1, '#a8d8e2');
  ctx.fillStyle = ice; roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.fill();
  ctx.save(); roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.clip();
  // Longitudinal brush sheen + pebble.
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(70,140,160,0.05)';
    ctx.fillRect(left, top + i * ((bottom - top) / 26), right - left, (bottom - top) / 26);
  }
  for (const p of PEBBLES) { ctx.fillStyle = `rgba(255,255,255,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); }
  // House rings.
  const rings = [[SHEET.houseR, '#17657e'], [SHEET.houseR * 0.66, '#f4fbfb'], [SHEET.houseR * 0.38, '#d93a2b'], [SHEET.houseR * 0.15, '#f4fbfb']];
  for (const [r, c] of rings) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = '#17323e'; ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 5, 0, 6.29); ctx.fill();
  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(23,70,90,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(left + 14, SHEET.centreY); ctx.lineTo(right - 14, SHEET.centreY); ctx.stroke();
  ctx.strokeStyle = '#d93a2b'; ctx.lineWidth = 4;
  for (const x of [SHEET.hogX, SHEET.backX]) { ctx.beginPath(); ctx.moveTo(x, top + 8); ctx.lineTo(x, bottom - 8); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(23,70,90,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, top + 8); ctx.lineTo(SHEET.teeX, bottom - 8); ctx.stroke();
  text(ctx, 'HOG LINE', SHEET.hogX, top + 22, 12, 'rgba(160,40,25,0.85)');
  text(ctx, 'BACK LINE', SHEET.backX - 4, bottom - 20, 11, 'rgba(160,40,25,0.8)');
  text(ctx, 'THE HOUSE', SHEET.houseX, SHEET.houseY - SHEET.houseR - 16, 13, 'rgba(18,70,90,0.85)');
  // Hack: two footholds the delivery slides from.
  ctx.fillStyle = '#274b5c';
  roundRect(ctx, SHEET.hackX - 34, SHEET.centreY - 30, 44, 13, 5); ctx.fill();
  roundRect(ctx, SHEET.hackX - 34, SHEET.centreY + 17, 44, 13, 5); ctx.fill();
  text(ctx, 'HACK', SHEET.hackX - 12, SHEET.centreY + 52, 11, 'rgba(18,70,90,0.8)');
  ctx.restore();
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 5; roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.stroke();
}

function drawStone(ctx, s, highlighted) {
  const team = TEAMS[s.team] || TEAMS.merah, r = SHEET.stoneR;
  ctx.fillStyle = 'rgba(20,50,60,0.30)';
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 6, r, r * 0.72, 0, 0, 6.29); ctx.fill();
  if (highlighted) {
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 6, 0, 6.29); ctx.stroke();
  }
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, r + 2);
  g.addColorStop(0, '#9fb4bc'); g.addColorStop(0.55, '#5d7078'); g.addColorStop(1, '#31434b');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(240,250,250,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(s.x, s.y, r - 3.5, 0, 6.29); ctx.stroke();
  // Coloured handle, rotated by the stone's turn so curl is visible.
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = team.dark; roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.main; roundRect(ctx, -11, -4.5, 22, 6, 3); ctx.fill();
  ctx.fillStyle = team.light; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
}

// A little curler: cap, team jersey, legs in a lunge, broom in both hands.
function drawCurler(ctx, x, y, teamKey, pose, t, facing = 1) {
  const team = TEAMS[teamKey];
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(20,50,60,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 26, 17, 5.5, 0, 0, 6.29); ctx.fill();
  const bob = pose === 'sweep' ? Math.sin(t * 16 + x) * 2.2 : 0;
  ctx.strokeStyle = '#22303a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  if (pose === 'deliver') {           // deep lunge out of the hack
    ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(-22, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(16, 22); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(-10, 25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, 8); ctx.lineTo(11, 25); ctx.stroke();
  }
  ctx.fillStyle = team.main; roundRect(ctx, -10, -14 + bob, 21, 25, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-10, -2 + bob, 21, 4);
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(2, -22 + bob, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.dark; ctx.beginPath(); ctx.arc(2, -25 + bob, 8.5, Math.PI, 6.29); ctx.fill();
  ctx.fillRect(2, -27 + bob, 13, 3.4);
  // Broom: shaft to the ice, brush head scrubbing when sweeping.
  const scrub = pose === 'sweep' ? Math.sin(t * 22 + x) * 7 : 0;
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(8, -6 + bob); ctx.lineTo(30 + scrub, 24); ctx.stroke();
  ctx.fillStyle = '#e8c85a'; roundRect(ctx, 20 + scrub, 21, 21, 8, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,20,0.8)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(23 + scrub + i * 4, 29); ctx.lineTo(23 + scrub + i * 4, 33); ctx.stroke(); }
  ctx.restore();
}

function drawHud(ctx, st) {
  ctx.fillStyle = 'rgba(24,14,8,0.82)'; roundRect(ctx, 54, 92, 1172, 50, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(243,217,164,0.5)'; ctx.lineWidth = 1.5; roundRect(ctx, 54, 92, 1172, 50, 12); ctx.stroke();
  text(ctx, 'SERUT ES', 118, 112, 19, '#f3d9a4', 'left', 800);
  text(ctx, `END ${Math.min(st.end, st.endsTotal)} / ${st.endsTotal}`, 330, 112, 19, '#ffffff');
  // Team score blocks with hammer marker and stones-in-hand pips.
  const block = (teamKey, cx) => {
    const team = TEAMS[teamKey];
    ctx.fillStyle = team.main; roundRect(ctx, cx - 118, 97, 236, 29, 9); ctx.fill();
    text(ctx, team.name, cx - 62, 112, 17, '#ffffff', 'center', 800);
    text(ctx, String(st.score[teamKey]), cx + 6, 112, 24, '#ffffff', 'center', 800);
    if (st.hammer === teamKey) text(ctx, '⚒ HAMMER', cx + 72, 112, 13, '#ffe9a8', 'center', 800);
    const thrownBy = st.stones.filter((s) => s.team === teamKey).length
      + (st.delivering && st.turnTeam === teamKey ? 1 : 0);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < 8 - thrownBy ? '#ffffff' : 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(cx - 96 + i * 15, 135, 4.6, 0, 6.29); ctx.fill();
      ctx.fillStyle = team.main; ctx.beginPath(); ctx.arc(cx - 96 + i * 15, 135, 2, 0, 6.29); ctx.fill();
    }
  };
  block('merah', 560); block('langit', 880);
  // Per-end score strip.
  let sx = 1046;
  text(ctx, 'ENDS', sx, 104, 10, '#cbb98f');
  st.endScores.forEach((e, i) => {
    text(ctx, `${e.merah}-${e.langit}`, sx + (i % 4) * 44, 122, 12, '#f3d9a4');
  });
  // Bottom control strip: power, spin, sweep, hint.
  ctx.fillStyle = 'rgba(24,14,8,0.82)'; roundRect(ctx, 54, 648, 1172, 56, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(243,217,164,0.5)'; roundRect(ctx, 54, 648, 1172, 56, 12); ctx.stroke();
  text(ctx, 'POWER', 92, 666, 12, '#cbb98f', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 92, 680, 300, 13, 6); ctx.fill();
  const pg = ctx.createLinearGradient(92, 0, 392, 0);
  pg.addColorStop(0, '#39b56b'); pg.addColorStop(0.62, '#f2b33d'); pg.addColorStop(1, '#d93a2b');
  ctx.fillStyle = pg; roundRect(ctx, 92, 680, 300 * st.power / 100, 13, 6); ctx.fill();
  text(ctx, `${Math.round(st.power)}`, 404, 687, 16, '#ffffff', 'left', 800);
  text(ctx, 'CURL  Q / E', 478, 666, 12, '#cbb98f', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 478, 680, 150, 13, 6); ctx.fill();
  ctx.fillStyle = '#7db8ff'; roundRect(ctx, 478 + 75 + Math.min(0, st.spin) * 34, 680, Math.abs(st.spin) * 34, 13, 6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(551, 678, 2.5, 17);
  text(ctx, st.spin < -0.15 ? '◀ in-turn' : st.spin > 0.15 ? 'out-turn ▶' : 'straight', 640, 687, 13, '#d9ecff', 'left');
  text(ctx, 'SWEEP!', 790, 666, 12, '#cbb98f', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 790, 680, 150, 13, 6); ctx.fill();
  ctx.fillStyle = '#39d0c4'; roundRect(ctx, 790, 680, 150 * st.sweepMeter, 13, 6); ctx.fill();
  text(ctx, st.hint, 960, 676, 13.5, '#f3d9a4', 'left', 600);
}

function banner(ctx, title, sub, color = '#f3d9a4') {
  ctx.fillStyle = 'rgba(20,12,6,0.78)'; roundRect(ctx, 390, 162, 500, sub ? 78 : 56, 16); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; roundRect(ctx, 390, 162, 500, sub ? 78 : 56, 16); ctx.stroke();
  text(ctx, title, 640, sub ? 188 : 190, 28, color, 'center', 800);
  if (sub) text(ctx, sub, 640, 218, 15, '#ffffff', 'center', 600);
}

export function draw(ctx, st, t) {
  drawHall(ctx, t);
  drawSheet(ctx);
  // Brush trail: pale scrubbed streaks the sweepers leave on the ice.
  for (const tr of st.trail) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * tr.life})`; ctx.lineWidth = tr.width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x2, tr.y2); ctx.stroke();
  }
  for (const p of st.particles) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * p.life})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  // Aim preview: dotted predicted line and the skip's broom target.
  if (st.mode === 'aim' && st.preview) {
    ctx.fillStyle = 'rgba(23,70,90,0.75)';
    st.preview.points.forEach((p, i) => {
      if (i % 2) return;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.29); ctx.fill();
    });
    const rest = st.preview.rest;
    ctx.strokeStyle = TEAMS.merah.main; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rest.x, rest.y, SHEET.stoneR + 3, 0, 6.29); ctx.stroke();
    drawCurler(ctx, Math.min(1136, st.target.x + 96), st.target.y - 96, 'merah', 'stand', t, -1);
  }
  const countingIds = new Set((st.counting || []).map((s) => s.id));
  for (const s of st.stones) if (!s.out) drawStone(ctx, s, countingIds.has(s.id));
  if (st.delivering) drawStone(ctx, st.delivering, false);
  // People: thrower at the hack, two sweepers racing the moving stone.
  if (st.mode === 'aim' || st.mode === 'aiThink') {
    drawCurler(ctx, SHEET.hackX - 52, SHEET.centreY - 6, st.turnTeam, 'deliver', t, 1);
    drawStone(ctx, { team: st.turnTeam, x: SHEET.hackX, y: SHEET.centreY, angle: st.spin * 0.6 }, false);
  }
  if (st.mode === 'sliding' && st.delivering) {
    const s = st.delivering, ahead = 46;
    drawCurler(ctx, s.x + ahead, s.y - 44, s.team, 'sweep', t, 1);
    drawCurler(ctx, s.x + ahead - 6, s.y + 46, s.team, 'sweep', t + 0.4, 1);
    if (st.sweepMeter > 0.25) text(ctx, 'SWEEP! SWEEP!', s.x + 60, s.y - 86, 17, '#0d5c66', 'center', 800);
  }
  drawHud(ctx, st);
  if (st.message) banner(ctx, st.message, st.submessage, st.messageColor);
  if (st.mode === 'title') drawTitle(ctx, st, t);
  if (st.mode === 'matchEnd') drawMatchEnd(ctx, st);
  if (st.paused) banner(ctx, 'PAUSED', 'Press P or Esc to keep sliding');
  if (st.showHelp) drawHelp(ctx);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(26,16,9,0.97)'; roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#c98a2d'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 20); ctx.stroke();
}
function drawTitle(ctx, st, t) {
  panel(ctx, 290, 128, 700, 470);
  text(ctx, 'SERUT ES', 640, 196, 64, '#f3d9a4', 'center', 800);
  text(ctx, 'Tropical Curling Club — Merah vs Langit', 640, 240, 20, '#ffffff', 'center', 600);
  // Decorative pair of stones under the title.
  drawStone(ctx, { team: 'merah', x: 585, y: 292, angle: 0.5 }, false);
  drawStone(ctx, { team: 'langit', x: 640, y: 292, angle: -0.4 }, false);
  drawStone(ctx, { team: 'merah', x: 695, y: 292, angle: 1.1 }, false);
  const lines = [
    `${st.endsTotal} ends · 8 stones each · nearest the button scores`,
    'Mouse aims · hold SPACE / mouse to charge · release to deliver',
    'Q / E set the curl · while it slides, hold mouse or mash S to SWEEP',
    'Sweeping carries the stone farther and holds its line straighter',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 348 + i * 30, 16.5, '#e9dcc2', 'center', 600));
  const names = ['1  CLUB (gentle AI)', '2  PROVINCIAL', '3  NATIONAL (ruthless)'];
  names.forEach((n, i) => {
    const x = 400 + i * 240;
    ctx.fillStyle = st.difficulty === i ? '#c98a2d' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x - 108, 478, 216, 40, 10); ctx.fill();
    text(ctx, n, x, 499, 14.5, st.difficulty === i ? '#241305' : '#f3d9a4', 'center', 800);
  });
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK or press ENTER to play', 640, 562, 21, '#ffd23d', 'center', 800);
  ctx.globalAlpha = 1;
}
function drawMatchEnd(ctx, st) {
  panel(ctx, 340, 170, 600, 380);
  const won = st.score.merah > st.score.langit, tied = st.score.merah === st.score.langit;
  text(ctx, tied ? 'A DRAWN MATCH' : won ? 'MERAH TAKES THE CLUB CUP!' : 'LANGIT TAKES THE CUP', 640, 246, 34, '#f3d9a4', 'center', 800);
  text(ctx, `${st.score.merah} — ${st.score.langit}`, 640, 316, 72, '#ffffff', 'center', 800);
  st.endScores.forEach((e, i) => text(ctx, `End ${i + 1}:  ${e.merah} – ${e.langit}`, 640, 382 + i * 26, 17, '#e9dcc2', 'center', 600));
  text(ctx, 'Press ENTER for a rematch', 640, 512, 19, '#ffd23d', 'center', 800);
}
function drawHelp(ctx) {
  panel(ctx, 330, 150, 620, 420);
  text(ctx, 'HOW TO CURL', 640, 196, 30, '#f3d9a4', 'center', 800);
  const lines = [
    'Aim with the mouse (or ← →). The dotted line previews the curl.',
    'Hold SPACE or the mouse button to charge power, release to throw.',
    'Q / E (or A / D) add turn: the stone bends more as it slows.',
    'While your stone slides, hold the mouse / mash S to sweep:',
    'the brushes melt a film of water — farther, and straighter.',
    'Only the team nearest the button scores, one per counting stone.',
    'The team that did not score holds the hammer (throws last).',
    'Short of the hog line or through the back line: stone removed.',
    'H help · P pause · M mute · R restart match',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 246 + i * 34, 16, '#e9dcc2', 'center', 600));
}
export { distToButton };
