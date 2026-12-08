// Dusk Derby Soccer — every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The pitch rectangle on screen: stands sit above it, hints below it. */
export const PITCH = { x: 40, y: 148, width: 1200, height: 522 };
export const PITCH_CX = PITCH.x + PITCH.width / 2;
export const PITCH_CY = PITCH.y + PITCH.height / 2;

/** Goal mouths: centred on the pitch's vertical middle, drawn just outside it. */
export const GOAL = { mouth: 150, depth: 20, post: 5 };
export const GOAL_TOP = PITCH_CY - GOAL.mouth / 2;
export const GOAL_BOTTOM = PITCH_CY + GOAL.mouth / 2;

/** A 3-minute cup final: two 90-second halves, sides swap at half-time. */
export const MATCH = { halfSeconds: 90, halves: 2 };

export const PLAYER = {
  radius: 13,
  walkSpeed: 195,
  sprintSpeed: 268,
  dribbleFactor: 0.82,
  staminaMax: 100,
  sprintDrain: 34,
  staminaRegen: 16,
  trapRadius: 22,
  tackleRadius: 24,
  tackleCooldown: 0.9,
};

export const BALL = {
  radius: 7,
  friction: 0.55,
  stopSpeed: 12,
  passSpeed: 470,
  shootSpeed: 820,
  crossbarHeight: 26,
  gravity: 620,
};

export const AI = {
  pressRadius: 260,
  shapeShift: 0.28,
  runAhead: 0.16,
  gkRushRadius: 170,
  gkLine: 26,
  reaction: 0.18,
};

/** The two original clubs. Home attacks right in the first half. */
export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#d8402f',
    shirtDark: '#a52a1e',
    shorts: '#ffffff',
    socks: '#d8402f',
    accent: '#ffb03a',
  },
  away: {
    key: 'away',
    name: 'Harbor Gulls',
    short: 'GUL',
    shirt: '#2f7fd4',
    shirtDark: '#1f5a9e',
    shorts: '#101820',
    socks: '#2f7fd4',
    accent: '#8fd0ff',
  },
};

/** 5-a-side shape, as fractions of the pitch, attacking to the right. */
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.5 },
  { role: 'DF', fx: 0.24, fy: 0.24 },
  { role: 'DF', fx: 0.24, fy: 0.76 },
  { role: 'MF', fx: 0.44, fy: 0.5 },
  { role: 'FW', fx: 0.63, fy: 0.5 },
];

export const PAL = {
  skyTop: '#2b2a55',
  skyMid: '#7a4a6e',
  skyLow: '#e08a4e',
  standBack: '#241d33',
  standFront: '#1a1526',
  standRoof: '#171224',
  flood: '#fff3c4',
  grassA: '#3f9e4d',
  grassB: '#379245',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  board: '#101623',
  boardEdge: '#2c3a52',
  text: '#f4f6fa',
  muted: '#aab4c4',
  gold: '#ffcf4d',
  banner: '#ffd23e',
  shadow: 'rgba(0,0,0,0.28)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';

/** Query params the screenshot stager understands: ?shot=<name>&seed=7 */
export const SHOTS = ['kickoff', 'goal', 'save', 'fulltime'];
