// End scoring and the computer skip's shot choice.
import { HOUSE, HACK, FRICTION, STONE_R, otherTeam } from './config.js';

export const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
export const inHouse = (s) => distToButton(s) <= HOUSE.rings[0] + STONE_R;

// Only one team scores in an end: a point for every stone of theirs that
// sits closer to the button than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.out && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const team = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== team) break;
    counting.push(s);
  }
  return { team, points: counting.length, counting };
}

// Speed that lets a stone glide from the hack to a target x and stop there.
export function drawSpeed(targetX) {
  return Math.sqrt(2 * FRICTION * Math.max(60, targetX - HACK.x));
}

// The AI skip reads the house: take out a shot stone that is beating it,
// guard its own shot stone late, otherwise draw to the button with a
// human wobble. Returns {angle, speed, spin, call} for the throw.
export function chooseAiShot(stones, team, stonesLeft, rng) {
  const mine = stones.filter((s) => !s.out && s.team === team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = stones.filter((s) => !s.out && s.team !== team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const wobble = () => (rng() - 0.5) * 2;
  let target, speed, call;
  if (theirs.length && (!mine.length || distToButton(theirs[0]) < distToButton(mine[0]))) {
    // Take-out weight at their shot stone, a touch firm so ours stays.
    target = { x: theirs[0].x, y: theirs[0].y };
    speed = drawSpeed(target.x) * 1.2;
    call = 'Take-out!';
  } else if (mine.length && stonesLeft <= 2 && rng() < 0.6) {
    // Guard the shot stone on the centre line.
    target = { x: HOUSE.x - 190, y: HOUSE.y + wobble() * 14 };
    speed = drawSpeed(target.x);
    call = 'Guard up.';
  } else {
    target = { x: HOUSE.x + wobble() * 26, y: HOUSE.y + wobble() * 44 };
    speed = drawSpeed(target.x) * (1 + wobble() * 0.035);
    call = 'Draw to the button.';
  }
  const spin = target.y >= HACK.y ? 1 : -1;
  // Aim off the line a little: the curl will bend it back.
  const aimY = target.y - spin * 34;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x) + wobble() * (call === 'Take-out!' ? 0.012 : 0.005);
  return { angle, speed, spin, call };
}

export function nextHammer(scorer, hammer) {
  // The team that did not score throws last next end; a blank end keeps it.
  return scorer ? otherTeam(scorer) : hammer;
}
