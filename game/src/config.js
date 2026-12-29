// Lantern Ice Curling — sheet geometry and tuning, in canvas pixels.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 56, y: 84, w: 884, h: 552 };
export const HOUSE = { x: 792, y: 360, rings: [128, 86, 46, 15] };
export const HACK = { x: 148, y: 360 };
export const HOG_X = 612;          // far hog line: a stone must cross it to stay
export const BACK_X = 936;         // back line behind the house
export const STONE_R = 17;
export const ENDS = 4;
export const STONES_PER_END = 8;   // per team, like the real game
export const FRICTION = 92;        // px/s^2 of ice drag on a sliding stone
export const SWEEP_FRICTION = 0.78; // sweeping polishes the ice: less drag, longer slide
export const CURL = 19;            // lateral pull from rotation, grows as speed drops
export const RESTITUTION = 0.92;   // stone-on-stone bounce
export const MIN_SPEED = 240;      // gentlest delivery (a soft guard)
export const MAX_SPEED = 560;      // hardest take-out weight
export const TEAMS = {
  red:  { name: 'Lantern Red',  short: 'RED',  main: '#d93a3a', dark: '#8f1d22', light: '#ff8a7a' },
  blue: { name: 'Harbour Blue', short: 'BLUE', main: '#2f6fd0', dark: '#17457f', light: '#8fc2ff' },
};
export const otherTeam = (t) => (t === 'red' ? 'blue' : 'red');
