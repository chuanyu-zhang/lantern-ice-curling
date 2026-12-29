// Lantern Ice Curling — match flow: ends, turns, hammer, AI replies.
import { VIEW, HACK, HOUSE, ENDS, STONES_PER_END, MIN_SPEED, MAX_SPEED, TEAMS, otherTeam } from './config.js';
import { makeStone, launch, stepStones, settleStones, anyMoving } from './physics.js';
import { scoreEnd, chooseAiShot, nextHammer } from './rules.js';
import { drawScene } from './render.js';
import { clack, brushHiss, chime, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.w; canvas.height = VIEW.h;

let rngState = 987654321;
const rng = () => (rngState = (rngState * 1103515245 + 12345) % 2147483648) / 2147483648;

const g = {
  stones: [], delivered: null, phase: 'title', end: 1, ends: ENDS,
  score: { red: 0, blue: 0 }, left: { red: 8, blue: 8 },
  hammer: 'red', turn: 'blue', aim: null, sweeping: false,
  message: '', banner: null, counting: [], touched: false, wait: 0,
};

// Power curve: draw weight sits near the middle of the drag.
const speedFor = (power) => MIN_SPEED + Math.pow(power, 1.25) * (MAX_SPEED - MIN_SPEED);

function say(text) { g.message = text; status.textContent = text; }

function newMatch() {
  g.score = { red: 0, blue: 0 }; g.end = 1; g.hammer = 'red';
  startEnd();
}

function startEnd() {
  g.stones = []; g.counting = []; g.banner = null;
  g.left = { red: STONES_PER_END, blue: STONES_PER_END };
  g.turn = otherTeam(g.hammer); // hammer team throws last
  say(`End ${g.end}. ${TEAMS[g.hammer].name} hold the hammer.`);
  nextTurn();
}

function nextTurn() {
  if (g.left.red === 0 && g.left.blue === 0) return finishEnd();
  if (g.left[g.turn] === 0) g.turn = otherTeam(g.turn);
  const stone = makeStone(g.turn, HACK.x, HACK.y);
  g.stones.push(stone);
  g.delivered = stone; g.touched = false;
  if (g.turn === 'red') {
    g.phase = 'aim';
    g.aim = { angle: 0, power: 0.4, spin: 1 };
    say(`Your stone. ${g.left.red} red and ${g.left.blue} blue to come. Drag to aim, release to deliver.`);
  } else {
    g.phase = 'aiWait'; g.wait = 0.9; g.aim = null;
    say('Harbour Blue skip is reading the house…');
  }
}

function deliver(angle, speed, spin, call) {
  g.left[g.turn]--;
  launch(g.delivered, angle, speed, spin);
  g.phase = 'sliding'; g.aim = null;
  if (call) say(call);
}

function finishDelivery() {
  settleStones(g.stones, g.delivered, g.touched);
  g.sweeping = false;
  const live = scoreEnd(g.stones);
  g.counting = live.counting;
  g.turn = otherTeam(g.turn);
  g.phase = 'pause'; g.wait = 0.55;
}

function finishEnd() {
  const result = scoreEnd(g.stones);
  g.counting = result.counting;
  if (result.team) g.score[result.team] += result.points;
  const title = result.team
    ? `${TEAMS[result.team].name} score ${result.points}`
    : 'Blank end';
  say(`${title}. Score ${g.score.red}–${g.score.blue}.`);
  g.banner = { title, sub: `End ${g.end} done · Red ${g.score.red} — ${g.score.blue} Blue` };
  if (result.team === 'red') chime();
  g.hammer = nextHammer(result.team, g.hammer);
  g.phase = 'endPause'; g.wait = 2.6;
}

function finishMatch() {
  const winner = g.score.red === g.score.blue ? null : g.score.red > g.score.blue ? 'red' : 'blue';
  g.banner = winner
    ? { title: `${TEAMS[winner].name} win ${Math.max(g.score.red, g.score.blue)}–${Math.min(g.score.red, g.score.blue)}`,
        sub: winner === 'red' ? 'The lanterns are yours. Press R to play again.' : 'Blue take the lanterns. Press R for a rematch.' }
    : { title: 'A tied match', sub: 'Honours even under the lanterns. Press R to play again.' };
  g.phase = 'over';
  say(g.banner.title);
  chime();
}

// ---- input: drag to aim, release to throw, hold to sweep ----
let dragging = false, sweepHeld = false;
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * VIEW.w / r.width, y: (ev.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener('pointerdown', (ev) => {
  const p = toGame(ev);
  if (g.phase === 'title' || g.phase === 'over') { newMatch(); return; }
  if (g.phase === 'aim') { dragging = true; updateAim(p); }
  if (g.phase === 'sliding') sweepHeld = true;
});
canvas.addEventListener('pointermove', (ev) => { if (dragging && g.phase === 'aim') updateAim(toGame(ev)); });
canvas.addEventListener('pointerup', () => {
  sweepHeld = false;
  if (dragging && g.phase === 'aim') {
    dragging = false;
    const speed = speedFor(g.aim.power);
    deliver(g.aim.angle, speed, g.aim.spin, 'Away it goes — hold SPACE to sweep!');
  }
});
function updateAim(p) {
  const dx = Math.max(30, p.x - HACK.x), dy = p.y - HACK.y;
  g.aim.angle = Math.max(-0.32, Math.min(0.32, Math.atan2(dy, dx)));
  g.aim.power = Math.max(0.05, Math.min(1, Math.hypot(dx, dy) / 620));
}
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === ' ') { sweepHeld = true; ev.preventDefault(); }
  if (k === 'm') setMuted(!isMuted());
  if (k === 'r') newMatch();
  if (g.phase === 'title' && (k === 'enter' || k === ' ')) newMatch();
  if (g.phase === 'aim' && g.aim) {
    if (k === 'q') g.aim.spin = -1;
    if (k === 'e') g.aim.spin = 1;
    if (k === 'arrowup') g.aim.power = Math.min(1, g.aim.power + 0.03);
    if (k === 'arrowdown') g.aim.power = Math.max(0.05, g.aim.power - 0.03);
    if (k === 'arrowleft') g.aim.angle -= 0.008;
    if (k === 'arrowright') g.aim.angle += 0.008;
    if (k === 'enter') {
      const speed = speedFor(g.aim.power);
      deliver(g.aim.angle, speed, g.aim.spin, 'Away it goes — hold SPACE to sweep!');
    }
  }
});
window.addEventListener('keyup', (ev) => { if (ev.key === ' ') sweepHeld = false; });

// ---- deterministic scenes for the entry screenshots (?shot=…) ----
function presetStone(team, x, y, spin = 1) {
  const s = makeStone(team, x, y); s.thrown = true; s.spin = spin; g.stones.push(s); return s;
}
function shotScene(kind) {
  g.score = { red: 3, blue: 2 }; g.end = 3; g.hammer = 'red';
  g.left = { red: 3, blue: 2 }; g.banner = null; g.counting = [];
  presetStone('blue', HOUSE.x - 8, HOUSE.y - 34, -1);
  presetStone('red', HOUSE.x + 22, HOUSE.y + 18, 1);
  presetStone('red', HOUSE.x - 58, HOUSE.y + 52, 1);
  presetStone('blue', HOUSE.x + 74, HOUSE.y - 66, -1);
  presetStone('red', HOUSE.x - 196, HOUSE.y - 12, 1);   // guard
  presetStone('blue', HOUSE.x - 268, HOUSE.y + 88, -1);
  g.counting = scoreEnd(g.stones).counting;
  if (kind === 'aim') {
    g.phase = 'aim'; g.turn = 'red';
    g.delivered = presetStone('red', HACK.x, HACK.y);
    g.aim = { angle: -0.045, power: 0.58, spin: 1 };
    say('Your stone, end 3. Red hold the hammer — draw inside the blue shot stone.');
  } else if (kind === 'sweep') {
    g.phase = 'sliding'; g.turn = 'red'; g.sweeping = true;
    const s = presetStone('red', 520, 318, 1);
    s.vx = 235; s.vy = 26; s.moving = true; g.delivered = s;
    for (let i = 0; i < 46; i++) {
      s.trail.push({ x: 520 - i * 7.5, y: 318 - i * 1.15 + Math.sin(i / 3) * 5, life: 1 - i / 60 });
    }
    say('Sweep! The brush trail polishes the ice — straighter and farther.');
  } else {
    g.phase = 'endPause'; g.turn = 'blue';
    g.score = { red: 5, blue: 2 };
    g.banner = { title: 'Lantern Red score 2', sub: 'End 3 done · Red 5 — 2 Blue · hammer stays red' };
    say('Lantern Red score 2. Gold rings mark the counting stones.');
  }
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  shotScene(params.get('shot'));
} else {
  g.phase = 'title';
  g.banner = { title: 'Lantern Ice Curling', sub: '4 ends vs the computer skip · click or press Enter to play' };
  say('Welcome to Lantern Ice. Click to start a 4-end match.');
  shotScene('aim'); g.phase = 'title';
  g.banner = { title: 'Lantern Ice Curling', sub: '4 ends vs the computer skip · click or press Enter to play' };
  g.aim = null;
}

let last = performance.now(), hissAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!params.has('shot')) {
    if (g.phase === 'sliding') {
      g.sweeping = g.turn === 'red' ? sweepHeld : Math.sin(now / 650) > 0.15; // blue sweepers brush in bursts
      if (g.sweeping && now - hissAt > 260) { brushHiss(); hissAt = now; }
      stepStones(g.stones, g.delivered, g.sweeping, dt, (hit) => { g.touched = true; clack(hit); });
      if (!anyMoving(g.stones)) finishDelivery();
    } else if (g.phase === 'aiWait') {
      g.wait -= dt;
      if (g.wait <= 0) {
        const shot = chooseAiShot(g.stones.filter((s) => s !== g.delivered), 'blue', g.left.blue, rng);
        deliver(shot.angle, shot.speed, shot.spin, `Blue skip calls: ${shot.call}`);
      }
    } else if (g.phase === 'pause' || g.phase === 'endPause') {
      g.wait -= dt;
      if (g.wait <= 0) {
        if (g.phase === 'pause') nextTurn();
        else if (g.end >= g.ends) finishMatch();
        else { g.end++; startEnd(); }
      }
    }
  }
  drawScene(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
