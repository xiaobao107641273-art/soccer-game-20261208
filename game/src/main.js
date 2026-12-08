// Dusk Derby Soccer — bootstrap, the fixed-step loop, screen flow and the
// screenshot stager hook. The game runs from plain static files: no build
// step, no network, no storage. `?shot=<name>&seed=7` stages a screenshot.

import { VIEW } from './config.js';
import { SoundEngine } from './audio.js';
import { InputState } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { MatchWorld } from './world.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotName = params.get('shot');

const world = new MatchWorld(seed);
const renderer = new Renderer(seed);
const input = new InputState(canvas);
const sound = new SoundEngine();

/** title | play | paused | fulltime — fulltime mirrors the world's phase. */
let screen = shotName ? 'play' : 'title';
let staged = null;
let lastTime = performance.now();
let accumulator = 0;

if (shotName) {
  staged = stageShot(shotName, world, input);
  screen = staged.screen;
}

function announce(text) {
  if (status) status.textContent = text;
}

/** Aim for a pass: the keys held, else straight toward the goal we attack. */
function passAim() {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x === 0 && y === 0) {
    x = world.attackedGoalX('home') > world.ball.x ? 1 : -1;
  }
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

function handleActions() {
  if (input.consume('KeyM')) {
    sound.ensure();
    sound.setMuted(!sound.muted);
    announce(sound.muted ? 'Sound muted' : 'Sound on');
  }
  if (screen === 'title') {
    if (input.consume('Enter') || input.consume('Space') || input.consumeClick()) {
      sound.ensure();
      sound.click();
      sound.whistle(1);
      screen = 'play';
      world.phase = 'kickoff';
      world.phaseTimer = 1.4;
      announce('Kick-off! You play the Ember Foxes in crimson.');
    }
    return;
  }
  if (screen === 'fulltime' || world.phase === 'fulltime') {
    if (input.consume('Enter') || input.consume('Space')) {
      sound.ensure();
      sound.click();
      world.reset(seed);
      screen = 'play';
      announce('A new match begins.');
    }
    return;
  }
  if (input.consume('KeyP')) {
    if (screen === 'play') {
      screen = 'paused';
      announce('Paused');
    } else if (screen === 'paused') {
      screen = 'play';
      announce('Resumed');
    }
    return;
  }
  if (screen === 'paused') {
    if (input.consumeClick() || input.consume('Enter')) screen = 'play';
    return;
  }
  if (screen !== 'play') return;

  const click = input.consumeClick();
  if (click) {
    sound.ensure();
    // Clicking a teammate passes to them; clicking open grass runs there.
    const mate = world.players.find(
      (p) => p.team === 'home' && p !== world.controlled && Math.hypot(p.x - click.x, p.y - click.y) < 30,
    );
    if (mate && world.ball.owner === world.controlled) {
      if (world.pass(world.controlled, mate)) sound.kick(0.7);
    } else if (world.controlled) {
      world.controlled.moveTarget = { x: click.x, y: click.y };
    }
    return;
  }
  if (input.consume('Space') || input.consume('KeyJ')) {
    if (world.ball.owner === world.controlled) {
      const aim = passAim();
      const target = world.bestPassTarget(world.controlled, aim.x, aim.y);
      if (target && world.pass(world.controlled, target)) sound.kick(0.7);
    }
  }
  if (input.consume('KeyK') || input.consume('KeyL')) {
    if (world.ball.owner === world.controlled && world.shoot(world.controlled)) sound.kick(1);
  }
  if (input.consume('KeyX')) {
    if (world.tackle(world.controlled)) sound.kick(0.5);
  }
  if (input.consume('Tab') || input.consume('KeyQ')) {
    world.switchPlayer();
    sound.click();
  }
}

/** One fixed simulation step, with the sounds phase changes call for. */
function stepWorld() {
  const before = world.phase;
  world.update(STEP, input);
  if (world.phase !== before) {
    if (world.phase === 'goal') sound.cheer();
    if (world.phase === 'halftime' || world.phase === 'fulltime') sound.whistle(world.phase === 'fulltime' ? 3 : 2);
    if (world.phase === 'play' && before === 'kickoff') sound.whistle(1);
    if (world.phase === 'fulltime') screen = 'fulltime';
  }
}

/** One frame: consume input, step the simulation, draw. */
function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  handleActions();
  // A staged screenshot is a frozen frame: the simulation already ran to the
  // moment the shot needs, and must not drift while the picture is taken.
  if (!shotName) {
    while (accumulator >= STEP) {
      accumulator -= STEP;
      stepWorld();
    }
  }
  const transform = renderer.fit(canvas);
  input.setTransform(transform.scale, transform.ox, transform.oy);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  renderer.fit(canvas);
  renderer.draw(ctx, world, screen, now / 1000);
  sound.setExcitement(world.excitement);
  requestAnimationFrame(frame);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();
/** Test hook: lets automated play-tests read the match state. */
window.__duskDerby = {
  world,
  get screen() {
    return screen;
  },
};
announce('Dusk Derby Soccer. Ember Foxes versus Harbor Gulls. Press Enter to kick off.');
requestAnimationFrame(frame);
