// Renderer: everything the eye sees — dusk sky, floodlit stands and a bobbing
// crowd, the striped pitch with its markings and goals, the players and the
// ball, the scoreboard, and the title / pause / full-time screens. All drawing
// is plain Canvas 2D; nothing is loaded from the network.

import {
  FONT, FONT_DISPLAY, GOAL, GOAL_BOTTOM, GOAL_TOP, PAL, PITCH,
  PITCH_CX, PITCH_CY, TEAMS, VIEW,
} from './config.js';
import { mulberry32, range } from './random.js';

const CROWD_SHIRTS = ['#d8402f', '#2f7fd4', '#f2c94c', '#e8e8e8', '#37b24d', '#f783ac', '#9775fa', '#ffa94d'];

/** One crowd dot in the stands, placed once from the seed. */
function makeCrowd(rnd) {
  const dots = [];
  for (let tier = 0; tier < 2; tier += 1) {
    const y0 = tier === 0 ? 64 : 106;
    const y1 = tier === 0 ? 96 : 138;
    for (let x = 52; x < 1228; x += 7) {
      if (rnd() < 0.12) continue;
      dots.push({
        x: x + range(rnd, -2, 2),
        y: range(rnd, y0, y1),
        r: range(rnd, 2.2, 3.4),
        color: CROWD_SHIRTS[Math.floor(rnd() * CROWD_SHIRTS.length)],
        phase: rnd() * Math.PI * 2,
        speed: range(rnd, 2.2, 4.2),
      });
    }
  }
  return dots;
}

export class Renderer {
  constructor(seed = 7) {
    this.crowd = makeCrowd(mulberry32(seed * 13 + 5));
  }

  /** Scale the 1280x720 logical view into the canvas, letterboxed. */
  fit(canvas) {
    const ctx = canvas.getContext('2d');
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    return { scale, ox, oy };
  }

  /** The match clock as a football clock: 180 seconds of play read as 90 minutes. */
  matchClock(world) {
    const minutes = ((world.half - 1) * 90 + world.clock) / 2;
    const m = Math.floor(minutes);
    const s = Math.floor((minutes - m) * 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  draw(ctx, world, screen, time) {
    this.drawSky(ctx, time);
    this.drawStands(ctx, world, time);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx, world, screen);
    this.drawBall(ctx, world);
    this.drawScoreboard(ctx, world);
    this.drawHints(ctx, world, screen);
    if (world.banner && world.bannerTimer > 0) this.drawBanner(ctx, world);
    if (world.phase === 'kickoff') this.drawCenterNote(ctx, 'KICK-OFF');
    if (screen === 'title') this.drawTitle(ctx, world);
    if (screen === 'paused') this.drawPause(ctx);
    if (screen === 'fulltime' || world.phase === 'fulltime') this.drawFulltime(ctx, world);
  }

  drawSky(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, 60);
    g.addColorStop(0, PAL.skyTop);
    g.addColorStop(0.55, PAL.skyMid);
    g.addColorStop(1, PAL.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, 62);
    // Low sun sinking behind the far stand.
    const sun = ctx.createRadialGradient(640, 58, 2, 640, 58, 46);
    sun.addColorStop(0, 'rgba(255,214,130,0.95)');
    sun.addColorStop(0.5, 'rgba(255,170,90,0.45)');
    sun.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(560, 0, 160, 62);
    // A few early stars.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 14; i += 1) {
      const x = (i * 173 + 41) % VIEW.width;
      const y = 6 + ((i * 29) % 26);
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 0.8 + i);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawStands(ctx, world, time) {
    // Roof line and two tiers of stands.
    ctx.fillStyle = PAL.standRoof;
    ctx.fillRect(0, 52, VIEW.width, 10);
    const g = ctx.createLinearGradient(0, 62, 0, 148);
    g.addColorStop(0, PAL.standBack);
    g.addColorStop(1, PAL.standFront);
    ctx.fillStyle = g;
    ctx.fillRect(0, 62, VIEW.width, 86);
    // Walkway between the tiers.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 99, VIEW.width, 4);
    // The crowd: dots that bob, harder when the game excites them.
    const amp = 0.8 + world.excitement * 3.2;
    for (const d of this.crowd) {
      const bob = Math.sin(time * d.speed + d.phase) * amp * (world.phase === 'goal' ? 2.2 : 1);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y + bob * 0.4, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floodlight pylons and their cones of light.
    for (const x of [70, 1210]) {
      ctx.strokeStyle = '#0d0a18';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 58);
      ctx.stroke();
      ctx.fillStyle = PAL.flood;
      ctx.beginPath();
      ctx.arc(x, 56, 9, 0, Math.PI * 2);
      ctx.fill();
      const cone = ctx.createLinearGradient(0, 60, 0, 300);
      cone.addColorStop(0, 'rgba(255,243,196,0.20)');
      cone.addColorStop(1, 'rgba(255,243,196,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x - 8, 60);
      ctx.lineTo(x + 8, 60);
      ctx.lineTo(x + 150, 300);
      ctx.lineTo(x - 150, 300);
      ctx.closePath();
      ctx.fill();
    }
    // Hoardings between the stands and the pitch.
    const ads = ['EMBER CUP', 'DUSK DERBY', 'FOXES', 'GULLS', 'EMBER CUP', 'DUSK DERBY'];
    for (let i = 0; i < 6; i += 1) {
      const x = 40 + i * 200;
      ctx.fillStyle = i % 2 === 0 ? '#f4f6fa' : '#ffd23e';
      ctx.fillRect(x, 138, 196, 10);
      ctx.fillStyle = i % 2 === 0 ? '#101623' : '#101623';
      ctx.font = `700 8px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ads[i], x + 98, 143.5);
    }
  }

  drawPitch(ctx) {
    // Mowing stripes.
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PAL.grassA : PAL.grassB;
      ctx.fillRect(PITCH.x + i * (PITCH.width / 10), PITCH.y, PITCH.width / 10, PITCH.height);
    }
    // A soft vignette so the middle reads brighter under the lights.
    const glow = ctx.createRadialGradient(PITCH_CX, PITCH_CY, 80, PITCH_CX, PITCH_CY, 720);
    glow.addColorStop(0, 'rgba(255,244,190,0.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);

    ctx.strokeStyle = PAL.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH_CX, PITCH.y);
    ctx.lineTo(PITCH_CX, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH_CX, PITCH_CY, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAL.line;
    ctx.beginPath();
    ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, spots and corner arcs, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH_CY - 132, 150, 264);
      ctx.strokeRect(Math.min(x0, x0 + dir * 66), PITCH_CY - 78, 66, 156);
      ctx.beginPath();
      ctx.arc(x0 + dir * 108, PITCH_CY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0 + dir * 150, PITCH_CY, 46, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
      ctx.stroke();
      const cy = side === 0 ? PITCH.y : PITCH.y + PITCH.height;
      ctx.beginPath();
      ctx.arc(x0, cy, 12, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      const cy2 = side === 0 ? PITCH.y + PITCH.height : PITCH.y;
      ctx.beginPath();
      ctx.arc(x0, cy2, 12, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }
  }

  drawGoals(ctx) {
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
      // Net: pale mesh inside the goal frame.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x0, GOAL_TOP, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let gx = x0 + 4; gx < x0 + GOAL.depth; gx += 5) {
        ctx.beginPath();
        ctx.moveTo(gx, GOAL_TOP);
        ctx.lineTo(gx, GOAL_BOTTOM);
        ctx.stroke();
      }
      for (let gy = GOAL_TOP + 5; gy < GOAL_BOTTOM; gy += 5) {
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x0 + GOAL.depth, gy);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(side === 0 ? PITCH.x - GOAL.post : PITCH.x + PITCH.width, GOAL_TOP - GOAL.post, GOAL.post, GOAL.mouth + GOAL.post * 2);
      ctx.fillRect(PITCH.x - GOAL.depth, GOAL_TOP - GOAL.post, GOAL.depth + (side === 0 ? GOAL.post : 0), GOAL.post);
      ctx.fillRect(PITCH.x + PITCH.width, GOAL_TOP - GOAL.post, GOAL.depth, GOAL.post);
      ctx.fillRect(PITCH.x - GOAL.depth, GOAL_BOTTOM, GOAL.depth + (side === 0 ? GOAL.post : 0), GOAL.post);
      ctx.fillRect(PITCH.x + PITCH.width, GOAL_BOTTOM, GOAL.depth, GOAL.post);
    }
  }

  drawPlayers(ctx, world, screen) {
    const sorted = [...world.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) this.drawPlayer(ctx, world, p, screen);
  }

  drawPlayer(ctx, world, p, screen) {
    const controlled = world.controlled === p && screen === 'play';
    const dive = p.dive > 0;
    const jump = p.celebrate > 0 ? Math.abs(Math.sin(p.celebrate * 9)) * 10 : 0;
    const x = p.x + (dive ? p.diveX * 14 : 0);
    const y = p.y - jump + (dive ? p.diveY * 10 : 0);
    // Shadow.
    ctx.fillStyle = PAL.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Control ring and stamina bar for the player you drive.
    if (controlled) {
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 16, y + 22, 32, 5);
      ctx.fillStyle = p.stamina > 30 ? '#7CFC66' : '#ffcf4d';
      ctx.fillRect(x - 15, y + 23, 30 * (p.stamina / 100), 3);
    }
    const shirt = p.role === 'GK' ? (p.team === 'home' ? '#f5b81d' : '#37b24d') : p.shirt;
    const dark = p.role === 'GK' ? (p.team === 'home' ? '#c78d08' : '#238a38') : p.shirtDark;
    // A diving keeper lies along the dive: rotate the body, not the shadow.
    ctx.save();
    ctx.translate(x, y);
    if (dive) ctx.rotate(Math.atan2(p.diveY, p.diveX) + Math.PI / 2);
    // Body: shirt circle with a darker rim, shorts, head.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.shorts;
    ctx.beginPath();
    ctx.arc(0, 9, 7, 0, Math.PI);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 3, -13, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 3, -15.5, 6, Math.PI, Math.PI * 2);
    ctx.fill();
    // Raised arms while celebrating a goal.
    if (p.celebrate > 0) {
      ctx.strokeStyle = shirt;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-16, -20);
      ctx.moveTo(8, -4);
      ctx.lineTo(16, -20);
      ctx.stroke();
    }
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), 0, 1);
    ctx.restore();
  }

  drawBall(ctx, world) {
    const b = world.ball;
    const lift = b.z * 0.9;
    const scale = 1 + b.z / 160;
    // Shadow stays on the grass.
    ctx.fillStyle = PAL.shadow;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 6, 8 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // The ball: white with black patches, outlined so it reads at speed.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, BALL_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 4.6 * scale, b.y - lift + Math.sin(a) * 4.6 * scale, 1.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Motion trail when it flies.
    const speed = Math.hypot(b.vx, b.vy);
    if (!b.owner && speed > 320) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - lift);
      ctx.lineTo(b.x - (b.vx / speed) * 26, b.y - lift - (b.vy / speed) * 26);
      ctx.stroke();
    }
  }

  drawScoreboard(ctx, world) {
    const w = 470;
    const x = (VIEW.width - w) / 2;
    const y = 6;
    ctx.fillStyle = PAL.board;
    ctx.strokeStyle = PAL.boardEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText('FOX', x + 62, y + 18);
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.fillText('GUL', x + w - 62, y + 18);
    ctx.fillStyle = PAL.text;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`${world.score.home}`, x + 138, y + 19);
    ctx.fillText(`${world.score.away}`, x + w - 138, y + 19);
    ctx.fillStyle = PAL.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('—', x + w / 2, y + 18);
    ctx.fillStyle = PAL.gold;
    ctx.font = `800 19px ${FONT}`;
    ctx.fillText(this.matchClock(world), x + w / 2, y + 19);
    ctx.fillStyle = PAL.muted;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText(`${world.halfLabel()}  ·  EMBER CUP FINAL`, x + w / 2, y + 39);
  }

  drawHints(ctx, world, screen) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(244,246,250,0.85)';
    ctx.font = `600 13px ${FONT}`;
    if (screen === 'play') {
      const hasBall = world.ball.owner === world.controlled;
      ctx.fillText(
        hasBall
          ? 'WASD / Arrows move · SPACE pass · K shoot · SHIFT sprint · TAB switch player · click a teammate to pass · P pause · M mute'
          : 'WASD / Arrows move · X tackle · SHIFT sprint · TAB switch player · click to run there · P pause · M mute',
        VIEW.width / 2, 696,
      );
    } else if (screen === 'title') {
      ctx.fillText('WASD move · SPACE pass · K shoot · X tackle · SHIFT sprint · TAB switch · mouse click to pass or run', VIEW.width / 2, 696);
    }
  }

  drawCenterNote(ctx, text) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(16,22,35,0.72)';
    roundRect(ctx, PITCH_CX - 90, PITCH_CY - 88, 180, 34, 8);
    ctx.fill();
    ctx.fillStyle = PAL.text;
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(text, PITCH_CX, PITCH_CY - 70);
  }

  drawBanner(ctx, world) {
    const t = world.bannerTimer;
    const total = world.bannerTotal || 2.6;
    const progress = Math.min(1, Math.max(0, 1 - t / total));
    const pop = progress < 0.15 ? 0.7 + (progress / 0.15) * 0.3 : 1;
    ctx.save();
    ctx.translate(PITCH_CX, 300);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 64px ${FONT_DISPLAY}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(16,22,35,0.85)';
    ctx.strokeText(world.banner, 0, 0);
    ctx.fillStyle = world.banner.startsWith('GOAL') ? PAL.banner : PAL.text;
    ctx.fillText(world.banner, 0, 0);
    ctx.restore();
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(10,12,26,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('—  THE EMBER CUP FINAL  —', VIEW.width / 2, 168);
    ctx.font = `900 92px ${FONT_DISPLAY}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(10,12,26,0.9)';
    ctx.strokeText('DUSK DERBY', VIEW.width / 2, 248);
    const grad = ctx.createLinearGradient(0, 200, 0, 300);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#ffd23e');
    ctx.fillStyle = grad;
    ctx.fillText('DUSK DERBY', VIEW.width / 2, 248);
    ctx.font = `800 30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Ember Foxes', 480, 318);
    ctx.fillStyle = PAL.muted;
    ctx.fillText('vs', VIEW.width / 2, 318);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Harbor Gulls', 800, 318);
    // Team colour chips.
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.beginPath();
    ctx.arc(380, 318, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.beginPath();
    ctx.arc(900, 318, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('Three minutes under the lights. Two halves. One cup.', VIEW.width / 2, 372);
    ctx.fillStyle = PAL.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('You play the Foxes, in crimson. Win the ball, shape the move, beat the keeper.', VIEW.width / 2, 402);
    // Start button.
    const pulse = 1 + Math.sin(Date.now() / 350) * 0.04;
    ctx.save();
    ctx.translate(VIEW.width / 2, 478);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = PAL.banner;
    roundRect(ctx, -150, -28, 300, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#101623';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('KICK OFF  —  ENTER', 0, 1);
    ctx.restore();
    ctx.fillStyle = 'rgba(244,246,250,0.75)';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('or click anywhere on the pitch', VIEW.width / 2, 528);
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(10,12,26,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.text;
    ctx.font = `900 56px ${FONT_DISPLAY}`;
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = PAL.muted;
    ctx.fillText('Press P or click to resume', VIEW.width / 2, 386);
  }

  drawFulltime(ctx, world) {
    ctx.fillStyle = 'rgba(10,12,26,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('—  FULL-TIME  —', VIEW.width / 2, 150);
    ctx.fillStyle = PAL.text;
    ctx.font = `900 44px ${FONT_DISPLAY}`;
    ctx.fillText(world.resultText(), VIEW.width / 2, 208);
    // Final score.
    ctx.font = `900 84px ${FONT_DISPLAY}`;
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.fillText(String(world.score.home), 540, 300);
    ctx.fillStyle = PAL.muted;
    ctx.font = `900 60px ${FONT_DISPLAY}`;
    ctx.fillText('–', VIEW.width / 2, 300);
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.fillText(String(world.score.away), 740, 300);
    ctx.font = `800 18px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('EMBER FOXES', 470, 360);
    ctx.fillText('HARBOR GULLS', 810, 360);
    // Match stats.
    const split = world.possessionSplit();
    ctx.fillStyle = PAL.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(`Shots   ${world.stats.homeShots}  –  ${world.stats.awayShots}`, VIEW.width / 2, 412);
    ctx.fillText(`Passes   ${world.stats.homePasses}  –  ${world.stats.awayPasses}`, VIEW.width / 2, 440);
    ctx.fillText(`Possession   ${split.home}%  –  ${split.away}%`, VIEW.width / 2, 468);
    // Possession bar.
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.fillRect(490, 492, 300 * (split.home / 100), 10);
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.fillRect(490 + 300 * (split.home / 100), 492, 300 * (split.away / 100), 10);
    ctx.fillStyle = PAL.text;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('Press ENTER to play again', VIEW.width / 2, 552);
  }
}

const BALL_RADIUS = 7;

/** A rounded rectangle path, filled and stroked by the caller. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
