// All drawing: the sheet from above, stones, brush trail, scoreboard.
import { VIEW, SHEET, HOUSE, HACK, HOG_X, BACK_X, STONE_R, TEAMS } from './config.js';

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 900; i++) {
    pebbles.push({ x: SHEET.x + rand() * SHEET.w, y: SHEET.y + rand() * SHEET.h, r: 0.8 + rand() * 1.8, a: 0.05 + rand() * 0.12 });
  }
}

export function drawScene(ctx, g) {
  drawRoom(ctx);
  drawSheet(ctx);
  drawHouse(ctx);
  drawLines(ctx);
  for (const s of g.stones) drawTrail(ctx, s);
  if (g.aim) drawAim(ctx, g);
  for (const s of g.stones) if (!s.out) drawStone(ctx, s, g);
  if (g.sweeping && g.delivered && !g.delivered.out) drawBrush(ctx, g.delivered);
  drawScoreboard(ctx, g);
  drawBanner(ctx, g);
}

function drawRoom(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#16283d'); grad.addColorStop(1, '#0b1624');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Paper lanterns strung over the rink — the house style of Lantern Ice.
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 140, y = 34 + Math.sin(i * 1.7) * 7;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 44);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.fill();
    ctx.fillStyle = i % 2 ? '#e8b34b' : '#d95f43';
    ctx.beginPath(); ctx.ellipse(x, y, 15, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(90,40,10,0.8)'; ctx.fillRect(x - 6, y - 14, 12, 4); ctx.fillRect(x - 6, y + 10, 12, 4);
  }
  ctx.fillStyle = '#f4e3bb';
  ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Lantern Ice Curling', 56, 52);
}

function drawSheet(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.55, '#cfe6f2'); ice.addColorStop(1, '#e6f3f9');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(255,255,255,${p.a + 0.1})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  // Skate-polished centre lane.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(SHEET.x, HOUSE.y - 58, SHEET.w, 116);
  ctx.restore();
  ctx.strokeStyle = '#7fa8bf'; ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.stroke();
}

function drawHouse(ctx) {
  const colours = ['#2f6fd0', '#f4f8fb', '#d93a3a', '#f4f8fb'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = colours[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(30,60,90,0.35)'; ctx.lineWidth = 1.5;
  for (const r of HOUSE.rings) { ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#22384d';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 4, 0, 7); ctx.fill();
}

function drawLines(ctx) {
  ctx.strokeStyle = 'rgba(34,56,77,0.55)'; ctx.lineWidth = 2;
  line(ctx, SHEET.x + 14, HOUSE.y, SHEET.x + SHEET.w - 14, HOUSE.y);           // centre line
  line(ctx, HOUSE.x, SHEET.y + 14, HOUSE.x, SHEET.y + SHEET.h - 14);           // tee line
  ctx.strokeStyle = '#d93a3a'; ctx.lineWidth = 5;
  line(ctx, HOG_X, SHEET.y + 16, HOG_X, SHEET.y + SHEET.h - 16);               // hog line
  ctx.strokeStyle = 'rgba(34,56,77,0.8)'; ctx.lineWidth = 3;
  line(ctx, BACK_X, SHEET.y + 16, BACK_X, SHEET.y + SHEET.h - 16);             // back line
  // The hack: two footholds the thrower pushes from.
  ctx.fillStyle = '#22384d';
  roundRect(ctx, HACK.x - 26, HACK.y - 34, 12, 26, 4); ctx.fill();
  roundRect(ctx, HACK.x - 26, HACK.y + 8, 12, 26, 4); ctx.fill();
  ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(34,56,77,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 34);
  ctx.fillText('HACK', HACK.x - 20, HACK.y + 62);
}

function drawTrail(ctx, s) {
  for (const p of s.trail) {
    ctx.fillStyle = `rgba(255,255,255,${0.5 * p.life})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 9, 0, 0, 7); ctx.fill();
  }
}

function drawStone(ctx, s, g) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,40,60,0.4)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 4;
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#f2f5f7'); body.addColorStop(0.7, '#b9c4cc'); body.addColorStop(1, '#7e8b94');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fill();
  ctx.restore();
  const team = TEAMS[s.team];
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1, 0, 7); ctx.stroke();
  // Coloured handle, turned by the stone's rotation as it travels.
  const turn = s.thrown ? (s.x + s.y) / 46 * (s.spin || 1) : -0.5;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(turn);
  ctx.fillStyle = team.main;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.light;
  roundRect(ctx, -11, -4.5, 22, 3.5, 2); ctx.fill();
  ctx.restore();
  if (g.counting && g.counting.includes(s)) {
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBrush(ctx, s) {
  const v = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / v, uy = s.vy / v;
  const bx = s.x + ux * 44, by = s.y + uy * 44;
  const wiggle = Math.sin(performance.now() / 28) * 13;
  ctx.save(); ctx.translate(bx - uy * wiggle, by + ux * wiggle); ctx.rotate(Math.atan2(uy, ux));
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5;
  line(ctx, 0, 0, 58, -34);
  ctx.fillStyle = '#e8b34b';
  roundRect(ctx, -7, -21, 14, 42, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -3; i <= 3; i++) ctx.fillRect(-7, i * 6 - 1, 14, 2);
  ctx.restore();
}

function drawAim(ctx, g) {
  const { angle, power, spin } = g.aim;
  const len = 90 + power * 240;
  const x2 = HACK.x + Math.cos(angle) * len, y2 = HACK.y + Math.sin(angle) * len;
  ctx.save();
  ctx.strokeStyle = 'rgba(217,58,58,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
  // Preview the bend: sample the curl curve the stone will roughly take.
  ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
  let px = HACK.x, py = HACK.y, a = angle;
  for (let i = 0; i < 26; i++) {
    a += spin * 0.0045 * (i / 10);
    px += Math.cos(a) * (len / 26); py += Math.sin(a) * (len / 26);
    ctx.lineTo(px, py);
  }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#d93a3a';
  ctx.beginPath(); ctx.arc(x2, y2, 7, 0, 7); ctx.fill();
  ctx.restore();
  // Weight meter under the sheet.
  const mx = SHEET.x + 10, my = SHEET.y + SHEET.h + 22, mw = 420;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, mx, my, mw, 16, 8); ctx.fill();
  const fill = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  fill.addColorStop(0, '#7fc97f'); fill.addColorStop(0.62, '#e8b34b'); fill.addColorStop(1, '#d93a3a');
  ctx.fillStyle = fill; roundRect(ctx, mx, my, mw * power, 16, 8); ctx.fill();
  ctx.fillStyle = '#f4e3bb'; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  const label = power < 0.3 ? 'guard weight' : power < 0.55 ? 'draw weight' : power < 0.8 ? 'hit weight' : 'take-out weight';
  ctx.fillText(`Weight: ${label}   ·   Curl: ${spin < 0 ? 'in-turn ◐' : spin > 0 ? 'out-turn ◑' : 'straight'} (Q/E)`, mx, my + 38);
}

function drawScoreboard(ctx, g) {
  const x = 972, y = 84, w = 252;
  ctx.fillStyle = 'rgba(10,24,40,0.88)';
  roundRect(ctx, x, y, w, 552, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 552, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#e8b34b';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('SCOREBOARD', x + w / 2, y + 38);
  ctx.fillStyle = '#dceef7'; ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`End ${Math.min(g.end, g.ends)} of ${g.ends}`, x + w / 2, y + 68);
  for (const [i, team] of ['red', 'blue'].entries()) {
    const ty = y + 96 + i * 118;
    const t = TEAMS[team];
    ctx.fillStyle = t.main; roundRect(ctx, x + 18, ty, w - 36, 100, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(t.name, x + 34, ty + 34);
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(team === 'red' ? 'You' : 'Computer skip', x + 34, ty + 58);
    if (g.hammer === team) ctx.fillText('🔨 hammer', x + 34, ty + 82);
    ctx.textAlign = 'right'; ctx.font = '800 52px system-ui, sans-serif';
    ctx.fillText(String(g.score[team]), x + w - 34, ty + 72);
    // Stones still to throw this end.
    for (let k = 0; k < g.left[team]; k++) {
      ctx.fillStyle = '#eef3f6';
      ctx.beginPath(); ctx.arc(x + 40 + k * 24, ty + 112, 8, 0, 7); ctx.fill();
      ctx.fillStyle = t.main; ctx.fillRect(x + 34 + k * 24, ty + 109, 12, 5);
    }
  }
  ctx.textAlign = 'left'; ctx.fillStyle = '#dceef7';
  ctx.font = '600 15px system-ui, sans-serif';
  wrapText(ctx, g.message, x + 20, y + 386, w - 40, 21);
  ctx.fillStyle = 'rgba(220,238,247,0.72)'; ctx.font = '13px system-ui, sans-serif';
  const help = g.phase === 'title'
    ? ['How to play:', 'Drag to aim, release', 'to throw. Q/E curl.', 'Hold SPACE to sweep.', 'Closest to button scores.']
    : g.phase === 'aim'
    ? ['Drag on the ice to aim,', 'release to deliver.', 'Q/E set the curl.', 'Hold SPACE to sweep.']
    : g.phase === 'sliding'
      ? ['Hold SPACE (or mouse)', 'to sweep: straighter,', 'farther. Watch it curl!']
      : ['Closest stone to the', 'button scores the end.', 'M mute · R new match'];
  help.forEach((row, i) => ctx.fillText(row, x + 20, y + 478 + i * 19));
}

function drawBanner(ctx, g) {
  if (!g.banner) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,30,0.72)';
  roundRect(ctx, 250, 292, 500, 128, 18); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2;
  roundRect(ctx, 250, 292, 500, 128, 18); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4e3bb';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(g.banner.title, 500, 348);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#dceef7';
  ctx.fillText(g.banner.sub, 500, 384);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' ');
  let row = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(row + word).width > maxW && row) { ctx.fillText(row, x, yy); row = ''; yy += lh; }
    row += word + ' ';
  }
  if (row) ctx.fillText(row.trim(), x, yy);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
