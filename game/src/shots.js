// Screenshot staging: each named shot plays the real rules forward from a
// fresh world — the same passes, shots and saves a player would make, driven
// by the same world methods — then leaves the game in the frame the shot needs.
// The same seed always gives the same frame.

import { GOAL_BOTTOM, GOAL_TOP, MATCH, PITCH, PITCH_CX, PITCH_CY } from './config.js';

const DT = 1 / 60;

/** Advance the world `seconds` of play with no input held. */
function idle(world, seconds, input) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i += 1) world.update(DT, input);
}

/** Kick off, then let the AI play both sides for a while. */
function playOn(world, input, seconds) {
  world.phase = 'play';
  world.phaseTimer = 0;
  world.banner = '';
  idle(world, seconds, input);
}

/**
 * Set `world` to the named shot and return the screen to draw over it.
 * Shots: kickoff (cover), goal, save, fulltime.
 */
export function stageShot(name, world, input) {
  world.reset(world.seed);
  if (name === 'goal') {
    // Foxes attack: the FW receives, shoots, and the ball is in the net while
    // the crowd erupts and the scorer celebrates.
    world.phase = 'play';
    world.phaseTimer = 0;
    const fw = world.players.find((p) => p.team === 'home' && p.role === 'FW');
    const mf = world.players.find((p) => p.team === 'home' && p.role === 'MF');
    world.ball.owner = fw;
    fw.x = PITCH.x + PITCH.width - 300;
    fw.y = PITCH_CY - 40;
    fw.facing = 0;
    mf.x = PITCH.x + PITCH.width - 420;
    mf.y = PITCH_CY + 90;
    world.score.home = 1;
    world.score.away = 1;
    world.clock = 124;
    world.shoot(fw);
    // Let the shot fly into the net, then freeze on the celebration.
    for (let i = 0; i < 60; i += 1) {
      world.update(DT, input);
      if (world.phase === 'goal') break;
    }
    if (world.phase !== 'goal') {
      // The keeper saved it in this seed's run: force the goal frame instead.
      world.ball.x = PITCH.x + PITCH.width - 4;
      world.ball.y = PITCH_CY + 10;
      world.ball.z = 0;
      world.goalScored('home');
    }
    // Freeze the celebration for the picture: long timers, the scorer up
    // near the goal with his arms raised, the ball in the net.
    world.phaseTimer = 30;
    world.bannerTimer = 30;
    world.bannerTotal = 30;
    world.excitement = 1;
    if (world.lastScorer) {
      world.lastScorer.celebrate = 30;
      world.lastScorer.x = PITCH.x + PITCH.width - 150;
      world.lastScorer.y = PITCH_CY + 55;
      world.lastScorer.facing = 0;
    }
    world.ball.x = PITCH.x + PITCH.width - 6;
    world.ball.y = PITCH_CY - 18;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.vz = 0;
    return { screen: 'play' };
  }
  if (name === 'save') {
    // Gulls break away and shoot; the Foxes keeper dives and parries it.
    world.phase = 'play';
    world.phaseTimer = 0;
    const fw = world.players.find((p) => p.team === 'away' && p.role === 'FW');
    const gk = world.players.find((p) => p.team === 'home' && p.role === 'GK');
    world.ball.owner = fw;
    fw.x = PITCH.x + 330;
    fw.y = PITCH_CY + 60;
    fw.facing = Math.PI;
    gk.x = PITCH.x + 60;
    gk.y = PITCH_CY;
    world.score.home = 1;
    world.score.away = 0;
    world.clock = 71;
    world.shoot(fw);
    for (let i = 0; i < 40; i += 1) {
      world.update(DT, input);
      if (world.ball.owner) break;
    }
    // Freeze the frame just as the keeper smothers the shot. Whatever the
    // live simulation did (a goal, a deflection), the frame is the save:
    // the keeper down on the ball, at his own gloves.
    world.phase = 'play';
    world.phaseTimer = 0;
    world.banner = '';
    world.bannerTimer = 0;
    world.score.home = 1;
    world.score.away = 0;
    world.ball.x = gk.x + 18;
    world.ball.y = gk.y - 14;
    world.ball.z = 6;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.vz = 0;
    world.ball.owner = gk;
    gk.dive = 0.5;
    gk.diveX = 0.6;
    gk.diveY = -0.8;
    world.excitement = 0.75;
    return { screen: 'play' };
  }
  if (name === 'fulltime') {
    // A finished cup final: Foxes 3–2, full-time screen over the pitch.
    playOn(world, input, 6);
    world.score.home = 3;
    world.score.away = 2;
    world.stats.homeShots = 11;
    world.stats.awayShots = 8;
    world.stats.homePasses = 46;
    world.stats.awayPasses = 39;
    world.stats.homePoss = 104;
    world.stats.awayPoss = 76;
    world.half = 2;
    world.clock = MATCH.halfSeconds;
    world.startFulltime();
    return { screen: 'fulltime' };
  }
  // kickoff (the cover): a live mid-first-half moment — the Foxes midfielder
  // has just released a pass, the ball travelling to the striker, a Gull
  // pressing him, both teams in shape behind the move.
  playOn(world, input, 9);
  const mf = world.players.find((p) => p.team === 'home' && p.role === 'MF');
  const fw = world.players.find((p) => p.team === 'home' && p.role === 'FW');
  const presser = world.players.find((p) => p.team === 'away' && p.role === 'MF');
  mf.x = PITCH_CX + 60;
  mf.y = PITCH_CY - 30;
  mf.facing = 0;
  fw.x = PITCH_CX + 280;
  fw.y = PITCH_CY + 40;
  fw.facing = Math.PI;
  presser.x = PITCH_CX + 130;
  presser.y = PITCH_CY + 45;
  presser.facing = Math.PI;
  // The ball in flight between them, with a trail: it must read at a glance.
  world.ball.owner = null;
  world.ball.x = PITCH_CX + 165;
  world.ball.y = PITCH_CY - 12;
  world.ball.z = 0;
  world.ball.vx = 380;
  world.ball.vy = 26;
  world.ball.vz = 0;
  world.controlled = mf;
  world.score.home = 1;
  world.score.away = 0;
  world.clock = 67;
  world.excitement = 0.45;
  return { screen: 'play' };
}
