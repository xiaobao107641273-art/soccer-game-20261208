// MatchWorld: the whole soccer simulation — players, ball physics, AI teams,
// restarts, goals, halves and the full-time whistle. Rendering never touches
// these rules; it only reads this state. Deterministic from one seed.

import {
  AI, BALL, FORMATION, GOAL, GOAL_BOTTOM, GOAL_TOP, MATCH,
  PITCH, PITCH_CX, PITCH_CY, PLAYER, TEAMS,
} from './config.js';
import { mulberry32, range } from './random.js';

const DT_EPS = 0.0001;

/** Distance between two points. */
function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** A player on the pitch. `side` is +1 when their team attacks to the right. */
function createPlayer(teamKey, slot, formation, attackRight) {
  const team = TEAMS[teamKey];
  const fx = attackRight ? formation.fx : 1 - formation.fx;
  return {
    team: teamKey,
    slot,
    role: formation.role,
    number: teamKey === 'home' ? [1, 4, 5, 8, 9][slot] : [1, 2, 3, 6, 10][slot],
    homeX: PITCH.x + fx * PITCH.width,
    homeY: PITCH.y + formation.fy * PITCH.height,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: attackRight ? 0 : Math.PI,
    stamina: PLAYER.staminaMax,
    moveX: 0,
    moveY: 0,
    moveTarget: null,
    lunge: 0,
    lungeX: 0,
    lungeY: 0,
    tackleAt: -10,
    challenge: 0,
    trapBan: 0,
    celebrate: 0,
    dive: 0,
    diveX: 0,
    diveY: 0,
    decideAt: 0,
    shirt: team.shirt,
    shirtDark: team.shirtDark,
    shorts: team.shorts,
  };
}

export class MatchWorld {
  constructor(seed = 7) {
    this.seed = seed;
    this.rnd = mulberry32(seed);
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rnd = mulberry32(seed);
    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.clock = 0;
    this.phase = 'kickoff';
    this.phaseTimer = 1.4;
    this.banner = '';
    this.bannerTimer = 0;
    this.bannerTotal = 1;
    this.excitement = 0.25;
    this.lastTouch = 'home';
    this.lastScorer = null;
    this.kickoffTeam = 'home';
    this.stats = { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0, homePoss: 0, awayPoss: 0 };
    this.players = [];
    for (let slot = 0; slot < 5; slot += 1) {
      this.players.push(createPlayer('home', slot, FORMATION[slot], true));
      this.players.push(createPlayer('away', slot, FORMATION[slot], false));
    }
    this.ball = { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, owner: null };
    this.looseTime = 0;
    this.controlled = this.players[8]; // home FW starts on the ball
    this.placeForKickoff('home');
  }

  /** Which way home attacks this half: +1 right in half 1, -1 left in half 2. */
  homeAttackDir() {
    return this.half === 1 ? 1 : -1;
  }

  /** The x of the goal a team defends this half. */
  defendedGoalX(teamKey) {
    const homeDir = this.homeAttackDir();
    if (teamKey === 'home') return homeDir === 1 ? PITCH.x : PITCH.x + PITCH.width;
    return homeDir === 1 ? PITCH.x + PITCH.width : PITCH.x;
  }

  /** The x of the goal a team attacks this half. */
  attackedGoalX(teamKey) {
    return this.defendedGoalX(teamKey === 'home' ? 'away' : 'home');
  }

  placeForKickoff(kickoffTeam) {
    this.kickoffTeam = kickoffTeam;
    const dir = this.homeAttackDir();
    for (const p of this.players) {
      const attackRight = (p.team === 'home') === (dir === 1);
      const f = FORMATION[p.slot];
      const fx = attackRight ? f.fx : 1 - f.fx;
      p.homeX = PITCH.x + fx * PITCH.width;
      p.homeY = PITCH.y + f.fy * PITCH.height;
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.facing = attackRight ? 0 : Math.PI;
      p.moveTarget = null;
      p.lunge = 0;
      p.dive = 0;
      p.celebrate = 0;
      p.challenge = 0;
      p.stamina = PLAYER.staminaMax;
    }
    const kicker = this.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    kicker.x = PITCH_CX - 24;
    kicker.y = PITCH_CY;
    this.ball.x = PITCH_CX;
    this.ball.y = PITCH_CY;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.owner = kicker;
    this.lastTouch = kickoffTeam;
    if (kickoffTeam === 'home') this.controlled = kicker;
  }

  /** The team that currently has the ball, or null while it is loose. */
  possessionTeam() {
    return this.ball.owner ? this.ball.owner.team : null;
  }

  goalScored(scoringTeam) {
    this.score[scoringTeam] += 1;
    this.lastScorer = this.ball.owner ?? this.players.find((p) => p.team === scoringTeam && p.role === 'FW');
    this.phase = 'goal';
    this.phaseTimer = 2.6;
    this.banner = `GOAL!  ${TEAMS[scoringTeam].name.toUpperCase()}`;
    this.bannerTimer = 2.6;
    this.bannerTotal = 2.6;
    this.excitement = 1;
    if (this.lastScorer) this.lastScorer.celebrate = 2.6;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
  }

  startHalftime() {
    this.phase = 'halftime';
    this.phaseTimer = 3.0;
    this.banner = 'HALF-TIME';
    this.bannerTimer = 3.0;
    this.bannerTotal = 3.0;
    this.ball.owner = null;
  }

  startFulltime() {
    this.phase = 'fulltime';
    this.phaseTimer = 0;
    this.banner = 'FULL-TIME';
    this.bannerTimer = 0;
    this.excitement = 0.7;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
  }

  beginSecondHalf() {
    this.half = 2;
    this.clock = 0;
    this.phase = 'kickoff';
    this.phaseTimer = 1.4;
    this.banner = 'SECOND HALF';
    this.bannerTimer = 1.4;
    this.bannerTotal = 1.4;
    this.placeForKickoff('away');
  }

  /** Set up a restart: ball placed, nearest eligible player takes it. */
  restart(kind, x, y, teamKey) {
    this.phase = 'restart';
    this.phaseTimer = 1.1;
    this.banner = kind;
    this.bannerTimer = 1.1;
    this.bannerTotal = 1.1;
    const taker = this.players
      .filter((p) => p.team === teamKey && p.role !== 'GK')
      .reduce((best, p) => (dist(p.x, p.y, x, y) < dist(best.x, best.y, x, y) ? p : best));
    taker.x = clamp(x, PITCH.x + 14, PITCH.x + PITCH.width - 14);
    taker.y = clamp(y, PITCH.y + 14, PITCH.y + PITCH.height - 14);
    taker.vx = 0;
    taker.vy = 0;
    this.ball.x = taker.x;
    this.ball.y = taker.y;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.owner = taker;
    this.lastTouch = teamKey;
    if (teamKey === 'home') this.controlled = taker;
  }

  /** A pass from the ball carrier toward a teammate. */
  pass(from, target) {
    if (!from || this.ball.owner !== from) return false;
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const lead = 0.35;
    const tx = target.x + target.vx * lead;
    const ty = target.y + target.vy * lead;
    const adx = tx - from.x;
    const ady = ty - from.y;
    const ad = Math.max(1, Math.hypot(adx, ady));
    const speed = clamp(BALL.passSpeed, 380, 560);
    this.ball.owner = null;
    this.ball.vx = (adx / ad) * speed;
    this.ball.vy = (ady / ad) * speed;
    this.ball.vz = 55;
    this.ball.x = from.x + (dx / d) * 16;
    this.ball.y = from.y + (dy / d) * 16;
    this.lastTouch = from.team;
    this.stats[from.team === 'home' ? 'homePasses' : 'awayPasses'] += 1;
    return true;
  }

  /** Pick the best pass target: most aligned with `aimX/aimY`, else ahead. */
  bestPassTarget(from, aimX, aimY) {
    const mates = this.players.filter((p) => p.team === from.team && p !== from);
    let best = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - from.x;
      const dy = m.y - from.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const align = (dx * aimX + dy * aimY) / d;
      const score = align * 1.4 - d * 0.0012 + (m.role === 'FW' ? 0.15 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best ?? mates[0];
  }

  /** A shot at the goal the carrier attacks, aimed away from the keeper. */
  shoot(from) {
    if (!from || this.ball.owner !== from) return false;
    const goalX = this.attackedGoalX(from.team);
    const gk = this.players.find((p) => p.team !== from.team && p.role === 'GK');
    const farY = gk.y > PITCH_CY ? GOAL_TOP + 22 : GOAL_BOTTOM - 22;
    const nearY = gk.y > PITCH_CY ? GOAL_BOTTOM - 22 : GOAL_TOP + 22;
    let aimY = this.rnd() < 0.62 ? farY : nearY;
    // Not every finish is on target: a rushed shot can drag wide, and the
    // keeper is beaten only by one inside the posts.
    if (this.rnd() < 0.25) {
      aimY = this.rnd() < 0.5 ? GOAL_TOP - 14 - this.rnd() * 22 : GOAL_BOTTOM + 14 + this.rnd() * 22;
    }
    const dx = goalX - from.x;
    const dy = aimY - from.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const speed = BALL.shootSpeed * (0.9 + this.rnd() * 0.2);
    // Rise so the ball is back under the bar when it reaches the goal line:
    // pick vz from the flight time, not a fixed height, so close-range shots
    // do not sail over the bar.
    const flight = d / speed;
    const arriveHeight = 8 + this.rnd() * 10;
    const vz = Math.min(260, Math.max(40, (arriveHeight + 0.5 * BALL.gravity * flight * flight) / flight));
    this.ball.owner = null;
    this.ball.vx = (dx / d) * speed;
    this.ball.vy = (dy / d) * speed;
    this.ball.vz = vz;
    this.ball.x = from.x + (dx / d) * 16;
    this.ball.y = from.y + (dy / d) * 16;
    this.lastTouch = from.team;
    this.stats[from.team === 'home' ? 'homeShots' : 'awayShots'] += 1;
    return true;
  }

  /** A slide tackle: lunge at the carrier; a hit pops the ball loose. */
  tackle(by) {
    if (!by || this.phase !== 'play') return false;
    const now = this.clock + this.half * 1000;
    if (now - by.tackleAt < PLAYER.tackleCooldown) return false;
    by.tackleAt = now;
    const carrier = this.ball.owner;
    if (!carrier || carrier.team === by.team) return false;
    const d = dist(by.x, by.y, carrier.x, carrier.y);
    if (d > 64) {
      by.lunge = 0.22;
      by.lungeX = (carrier.x - by.x) / d;
      by.lungeY = (carrier.y - by.y) / d;
      return true;
    }
    this.popLoose(by.x, by.y, carrier);
    return true;
  }

  /** Knock the ball loose from its carrier, sideways past the challenger. */
  popLoose(fromX, fromY, carrier) {
    const base = Math.atan2(this.ball.y - fromY, this.ball.x - fromX);
    const side = this.rnd() < 0.5 ? 1 : -1;
    const angle = base + side * (Math.PI / 2 + (this.rnd() - 0.5) * 0.6);
    this.ball.owner = null;
    this.ball.vx = Math.cos(angle) * 260;
    this.ball.vy = Math.sin(angle) * 260;
    this.ball.vz = 40;
    this.lastTouch = carrier.team;
    // The carrier who just lost it cannot win it straight back.
    carrier.trapBan = 0.4;
  }

  /** Switch control to the home player nearest the ball. */
  switchPlayer() {
    const home = this.players.filter((p) => p.team === 'home' && p.role !== 'GK');
    let best = home[0];
    let bestD = Infinity;
    for (const p of home) {
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    this.controlled = best;
    this.controlled.moveTarget = null;
    return best;
  }

  /** One fixed simulation step. `input` carries the live keys and clicks. */
  update(dt, input) {
    if (this.ball.owner) this.looseTime = 0;
    else this.looseTime += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.updateBall(dt);
      this.updateCelebration(dt);
      if (this.phaseTimer <= 0) {
        this.banner = '';
        this.phase = 'kickoff';
        this.phaseTimer = 1.4;
        // The conceding team kicks off.
        this.placeForKickoff(this.lastScorer.team === 'home' ? 'away' : 'home');
      }
      return;
    }
    if (this.phase === 'halftime') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.beginSecondHalf();
      return;
    }
    if (this.phase === 'kickoff' || this.phase === 'restart') {
      this.phaseTimer -= dt;
      this.updateBall(dt);
      if (this.phaseTimer <= 0) {
        this.phase = 'play';
        this.banner = '';
      }
      return;
    }
    if (this.phase === 'fulltime') {
      this.excitement = Math.max(0.3, this.excitement - dt * 0.05);
      return;
    }
    if (this.phase !== 'play') return;

    this.clock += dt;
    const poss = this.possessionTeam();
    if (poss === 'home') this.stats.homePoss += dt;
    else if (poss === 'away') this.stats.awayPoss += dt;

    if (this.clock >= MATCH.halfSeconds) {
      if (this.half === 1) this.startHalftime();
      else this.startFulltime();
      return;
    }

    this.updateControlled(dt, input);
    this.updateAI(dt);
    this.updatePlayers(dt);
    this.updateBall(dt);
    this.checkGoalsAndBounds();
    this.excitement += ((poss ? 0.3 : 0.2) - this.excitement) * dt * 0.2;
  }

  updateControlled(dt, input) {
    const p = this.controlled;
    if (!p || this.phase !== 'play') return;
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx !== 0 || my !== 0) {
      p.moveTarget = null;
      const len = Math.hypot(mx, my);
      p.moveX = mx / len;
      p.moveY = my / len;
      p.facing = Math.atan2(my, mx);
    } else if (p.moveTarget) {
      const dx = p.moveTarget.x - p.x;
      const dy = p.moveTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 8) {
        p.moveTarget = null;
        p.moveX = 0;
        p.moveY = 0;
      } else {
        p.moveX = dx / d;
        p.moveY = dy / d;
        p.facing = Math.atan2(dy, dx);
      }
    } else {
      p.moveX = 0;
      p.moveY = 0;
    }
    p.sprinting = Boolean(input.sprint) && (p.moveX !== 0 || p.moveY !== 0);
  }

  /** Decide a target for every AI player, then steer them there. */
  updateAI(dt) {
    const ball = this.ball;
    const carrier = ball.owner;
    const poss = carrier ? carrier.team : null;
    const dir = this.homeAttackDir();
    for (const p of this.players) {
      if (p === this.controlled && this.phase === 'play') continue;
      const attackRight = (p.team === 'home') === (dir === 1);
      const goalX = this.attackedGoalX(p.team);
      const ownGoalX = this.defendedGoalX(p.team);
      let tx;
      let ty;
      let wantBall = false;

      if (p.role === 'GK') {
        p.sprinting = false;
        tx = ownGoalX + (ownGoalX < PITCH_CX ? AI.gkLine : -AI.gkLine);
        ty = clamp(PITCH_CY + (ball.y - PITCH_CY) * 0.7, GOAL_TOP + 12, GOAL_BOTTOM - 12);
        // React to an incoming shot: cut across to where the ball will cross
        // the goal line, instead of waiting on it. The keeper is human: he
        // needs a beat to read the shot and his read is never exact, so a
        // well-placed finish still beats him. While reacting, do not rush
        // out — chasing a screaming shot concedes the far corner.
        let reacting = false;
        if (!carrier && Math.abs(ball.vx) > 200 && this.looseTime > AI.reaction) {
          if (!p.shotSeen) {
            p.shotSeen = true;
            p.interceptError = (this.rnd() - 0.5) * 90;
          }
          const t = (ownGoalX - ball.x) / ball.vx;
          if (t > 0 && t < 0.9) {
            const predictedY = ball.y + ball.vy * t + p.interceptError;
            if (Math.abs(predictedY - PITCH_CY) < 140) {
              ty = clamp(predictedY, GOAL_TOP + 6, GOAL_BOTTOM - 6);
              p.sprinting = true;
              reacting = true;
            }
          }
        }
        if (carrier) p.shotSeen = false;
        if (!reacting && (!carrier || carrier.team !== p.team)) {
          const ballSpeed = Math.hypot(ball.vx, ball.vy);
          const dGoal = dist(ball.x, ball.y, ownGoalX, PITCH_CY);
          // Rush out only for a ball the keeper can reach first: one rolling
          // away from the goal, or nearly stopped. A ball rolling toward the
          // goal is met on the line, or the keeper is caught out of it.
          const towardGoal = (ownGoalX - ball.x) * ball.vx > 0;
          if (dGoal < AI.gkRushRadius && Math.abs(ball.y - PITCH_CY) < 130 && ballSpeed < 300 && (!towardGoal || ballSpeed < 100)) {
            tx = ball.x;
            ty = ball.y;
            wantBall = true;
          }
        }
        if (carrier && carrier.team === p.team) {
          ty = PITCH_CY;
        }
      } else {
        const f = FORMATION[p.slot];
        const fx = attackRight ? f.fx : 1 - f.fx;
        let ax = PITCH.x + fx * PITCH.width;
        let ay = PITCH.y + f.fy * PITCH.height;
        ax += (ball.x - PITCH_CX) * AI.shapeShift * (poss === p.team ? 0.45 : 0.25);
        ay += (ball.y - PITCH_CY) * 0.18;
        if (poss === p.team && p.role === 'FW') ax += AI.runAhead * PITCH.width * (attackRight ? 1 : -1);
        if (poss === p.team && p.role === 'MF') ax += 0.06 * PITCH.width * (attackRight ? 1 : -1);
        tx = ax;
        ty = ay;

        // The nearest outfield player presses the carrier; the second-nearest
        // cuts off the carrier's route to goal, so one sidestep cannot beat
        // the whole defence. The rest hold shape.
        if (!carrier || carrier.team !== p.team) {
          const mates = this.players.filter((q) => q.team === p.team && q.role !== 'GK' && q !== this.controlled);
          const sorted = [...mates].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
          if (sorted[0] === p) {
            tx = ball.x;
            ty = ball.y;
            wantBall = true;
          } else if (sorted[1] === p && carrier) {
            const dx = ownGoalX - carrier.x;
            const dy = PITCH_CY - carrier.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            tx = carrier.x + (dx / d) * 70;
            ty = carrier.y + (dy / d) * 70;
          }
        }
        // Support run: the nearest mate to our carrier pushes toward goal.
        if (carrier && carrier.team === p.team && p !== carrier) {
          const mates = this.players.filter((q) => q.team === p.team && q !== carrier && q.role !== 'GK');
          const nearest = mates.reduce((a, b) => (dist(a.x, a.y, carrier.x, carrier.y) < dist(b.x, b.y, carrier.x, carrier.y) ? a : b));
          if (nearest === p) {
            tx = carrier.x + (goalX - carrier.x) * 0.35;
            ty = clamp(carrier.y + (carrier.y > PITCH_CY ? -90 : 90), PITCH.y + 30, PITCH.y + PITCH.height - 30);
          }
        }
        p.sprinting = wantBall && dist(p.x, p.y, ball.x, ball.y) > 90;
      }

      // AI with the ball: dribble upfield, pass under pressure, shoot in range.
      if (carrier === p) {
        const dx = goalX - p.x;
        const dy = PITCH_CY - p.y;
        const dGoal = Math.hypot(dx, dy);
        const presser = this.players
          .filter((q) => q.team !== p.team)
          .reduce((a, b) => (dist(a.x, a.y, p.x, p.y) < dist(b.x, b.y, p.x, p.y) ? a : b));
        const pressure = dist(presser.x, presser.y, p.x, p.y);
        p.decideAt -= dt;
        if (p.decideAt <= 0) {
          // Shoot when open, or from point-blank range; otherwise keep the
          // move alive with a pass instead of forcing a blocked shot.
          const open = pressure > 55;
          if (dGoal < 330 && Math.abs(p.y - PITCH_CY) < 190 && (open || dGoal < 240) && this.rnd() < 0.7) {
            this.shoot(p);
          } else if (pressure < 55 && this.rnd() < 0.5) {
            const aimX = attackRight ? 1 : -1;
            const target = this.bestPassTarget(p, aimX, (PITCH_CY - p.y) * 0.004);
            if (target) this.pass(p, target);
          }
          p.decideAt = 0.4 + this.rnd() * 0.5;
        }
        // Dribble toward goal, sidestepping the nearest defender instead of
        // backing away from him: run around the presser, not away from goal.
        let mx = dx / Math.max(1, dGoal);
        let my = dy / Math.max(1, dGoal);
        if (pressure < 70) {
          const px = -my;
          const py = mx;
          const side = Math.sign((presser.x - p.x) * px + (presser.y - p.y) * py) || 1;
          mx += px * -side * 0.8;
          my += py * -side * 0.8;
        }
        const len = Math.max(1, Math.hypot(mx, my));
        p.moveX = mx / len;
        p.moveY = my / len;
        p.facing = Math.atan2(p.moveY, p.moveX);
        p.sprinting = dGoal > 260 && pressure > 60;
      } else {
        const dx = tx - p.x;
        const dy = ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          p.moveX = dx / d;
          p.moveY = dy / d;
          p.facing = Math.atan2(dy, dx);
        } else {
          p.moveX = 0;
          p.moveY = 0;
        }
        if (wantBall && !carrier) p.sprinting = d > 120;
      }
    }
  }

  updatePlayers(dt) {
    for (const p of this.players) {
      if (p.trapBan > 0) p.trapBan -= dt;
      // Stamina: sprinting drains, everything else regains.
      if (p.sprinting && p.stamina > 1) p.stamina -= PLAYER.sprintDrain * dt;
      else p.stamina += PLAYER.staminaRegen * dt;
      p.stamina = clamp(p.stamina, 0, PLAYER.staminaMax);

      let speed = p.sprinting && p.stamina > 1 ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
      if (p.role === 'GK') speed *= 1.12;
      if (this.ball.owner === p) speed *= PLAYER.dribbleFactor;
      if (p.lunge > 0) {
        p.lunge -= dt;
        p.x += p.lungeX * 420 * dt;
        p.y += p.lungeY * 420 * dt;
      } else {
        p.x += p.moveX * speed * dt;
        p.y += p.moveY * speed * dt;
      }
      if (p.dive > 0) p.dive -= dt;
      p.x = clamp(p.x, PITCH.x - 4, PITCH.x + PITCH.width + 4);
      p.y = clamp(p.y, PITCH.y - 4, PITCH.y + PITCH.height + 4);

      // A defender glued to the carrier pokes the ball loose. The challenge
      // radius must exceed the separation radius below, or a defender could
      // never stay close enough to win it.
      const carrier = this.ball.owner;
      if (carrier && carrier.team !== p.team && this.phase === 'play') {
        if (dist(p.x, p.y, carrier.x, carrier.y) < 26) {
          p.challenge += dt;
          if (p.challenge > 0.25) {
            p.challenge = 0;
            this.popLoose(p.x, p.y, carrier);
          }
        } else {
          p.challenge = 0;
        }
      }
    }
    // Gentle separation so players never stack on one spot.
    for (let i = 0; i < this.players.length; i += 1) {
      for (let j = i + 1; j < this.players.length; j += 1) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > DT_EPS && d < PLAYER.radius * 1.7) {
          const push = (PLAYER.radius * 1.7 - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  updateBall(dt) {
    const b = this.ball;
    if (b.owner) {
      const o = b.owner;
      b.x = o.x + Math.cos(o.facing) * 17;
      b.y = o.y + Math.sin(o.facing) * 17;
      b.z = 0;
      return;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.z > 0) b.vz -= BALL.gravity * dt;
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -120) b.vz = -b.vz * 0.35;
      else b.vz = 0;
    }
    const drag = Math.max(0, 1 - BALL.friction * dt);
    b.vx *= drag;
    b.vy *= drag;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < BALL.stopSpeed) {
      b.vx = 0;
      b.vy = 0;
    }
    // A slow ball near a player is trapped; a fast one deflects off them.
    // Anything under the bar can be touched; only a low, slow ball is caught.
    for (const p of this.players) {
      if (this.phase !== 'play' && this.phase !== 'restart' && this.phase !== 'kickoff') continue;
      if (p.trapBan > 0) continue;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < PLAYER.trapRadius && b.z < BALL.crossbarHeight) {
        // Passes arrive under the trap speed and are caught; shots arrive
        // over it and are parried instead.
        if (speed < 480 && b.z < 14) {
          b.owner = p;
          b.vx = 0;
          b.vy = 0;
          b.vz = 0;
          this.lastTouch = p.team;
          if (p.team === 'home' && this.phase === 'play') this.controlled = p;
          break;
        }
        const nx = (b.x - p.x) / Math.max(1, d);
        const ny = (b.y - p.y) / Math.max(1, d);
        const dot = b.vx * nx + b.vy * ny;
        if (dot < 0) {
          // Head-on: the ball bounces back off the player.
          b.vx -= 2 * dot * nx;
          b.vy -= 2 * dot * ny;
          b.vx *= 0.55;
          b.vy *= 0.55;
        } else {
          // A graze still touches the ball: shove it off its line and slow it,
          // or a shot would slip past a keeper standing on its path.
          b.vx = b.vx * 0.7 + nx * 200;
          b.vy = b.vy * 0.7 + ny * 200;
        }
        if (p.role === 'GK' && p.team !== this.lastTouch) {
          p.dive = 0.5;
          p.diveX = nx;
          p.diveY = ny;
        }
      }
    }
  }

  updateCelebration(dt) {
    for (const p of this.players) {
      if (p.celebrate > 0) {
        p.celebrate -= dt;
        p.y += Math.sin(p.celebrate * 14) * 0.6;
      }
    }
  }

  checkGoalsAndBounds() {
    const b = this.ball;
    if (b.owner) return;
    const inMouth = b.y > GOAL_TOP && b.y < GOAL_BOTTOM;
    if (b.x < PITCH.x) {
      if (inMouth && b.z < BALL.crossbarHeight) {
        this.goalScored('away');
        return;
      }
      if (inMouth) {
        this.restart('GOAL KICK', PITCH.x + 170, PITCH_CY + (b.y > PITCH_CY ? 60 : -60), 'home');
        return;
      }
      this.restart('THROW-IN', PITCH.x + 24, clamp(b.y, PITCH.y + 30, PITCH.y + PITCH.height - 30), this.lastTouch === 'home' ? 'away' : 'home');
      return;
    }
    if (b.x > PITCH.x + PITCH.width) {
      if (inMouth && b.z < BALL.crossbarHeight) {
        this.goalScored('home');
        return;
      }
      if (inMouth) {
        this.restart('GOAL KICK', PITCH.x + PITCH.width - 170, PITCH_CY + (b.y > PITCH_CY ? 60 : -60), 'away');
        return;
      }
      this.restart('THROW-IN', PITCH.x + PITCH.width - 24, clamp(b.y, PITCH.y + 30, PITCH.y + PITCH.height - 30), this.lastTouch === 'home' ? 'away' : 'home');
      return;
    }
    if (b.y < PITCH.y) {
      this.restart('THROW-IN', clamp(b.x, PITCH.x + 40, PITCH.x + PITCH.width - 40), PITCH.y + 24, this.lastTouch === 'home' ? 'away' : 'home');
      return;
    }
    if (b.y > PITCH.y + PITCH.height) {
      this.restart('THROW-IN', clamp(b.x, PITCH.x + 40, PITCH.x + PITCH.width - 40), PITCH.y + PITCH.height - 24, this.lastTouch === 'home' ? 'away' : 'home');
    }
  }

  /** Clock text for the scoreboard: half time as MM:SS. */
  clockText() {
    const total = Math.min(this.clock, MATCH.halfSeconds);
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  halfLabel() {
    return this.half === 1 ? '1ST HALF' : '2ND HALF';
  }

  /** Possession split as whole percents, for the full-time screen. */
  possessionSplit() {
    const total = this.stats.homePoss + this.stats.awayPoss;
    if (total < 1) return { home: 50, away: 50 };
    const home = Math.round((this.stats.homePoss / total) * 100);
    return { home, away: 100 - home };
  }

  resultText() {
    if (this.score.home > this.score.away) return 'EMBER FOXES WIN THE CUP';
    if (this.score.away > this.score.home) return 'HARBOR GULLS WIN THE CUP';
    return 'ALL SQUARE — SHARED GLORY';
  }
}
