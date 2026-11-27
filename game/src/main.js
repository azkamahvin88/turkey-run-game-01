// Gobble Dash — Thanksgiving Great Escape.
// One job: the game loop and the rules that tie everything together —
// states (title / playing / caught / escaped), scoring, collisions,
// the farmer closing in, stage changes, restart, and the deterministic
// screenshot + autotest hooks (?shot= / ?autotest=1).

import {
  CAUGHT_GAP,
  CORN_SCORE,
  DASH_GAP_BONUS,
  ESCAPE_DISTANCE,
  FEATHER_SCORE,
  GROUND_Y,
  HIT_GAP_PENALTY,
  MAX_DASH,
  MAX_LIVES,
  STAGES,
  STAGE_SURGE,
  VIEW_H,
  VIEW_W,
  stageFor,
  stageSpeed,
} from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import {
  TOUCH_BUTTONS,
  drawBackground,
  drawEnd,
  drawGate,
  drawHUD,
  drawKnife,
  drawObstacle,
  drawParticles,
  drawPickup,
  drawTitle,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor() {
    this.sounds = new SoundBank();
    this.input = new Input(canvas);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();
    this.state = 'title';
    this.staged = false;
    this.time = 0;
    this.score = 0;
    this.distance = 0;
    this.corn = 0;
    this.lives = MAX_LIVES;
    this.dash = 1;
    this.stageIndex = 0;
    this.bestDistance = 0;
    this.hidePrompt = false;
    this.paused = false;
    this.dashTimer = 0;
    this.flashTimer = 0;
    this.announce = '';
    this.announceTimer = 0;
    this.resetRun();
    this.state = 'title';
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get speed() {
    let s = stageSpeed(this.stageIndex);
    if (this.dashTimer > 0) s *= 1.9;
    return s;
  }

  resetRun() {
    this.turkey.reset();
    this.farmer.reset();
    this.world.reset();
    this.score = 0;
    this.distance = 0;
    this.corn = 0;
    this.lives = MAX_LIVES;
    this.dash = 1;
    this.stageIndex = 0;
    this.hidePrompt = false;
    this.dashTimer = 0;
    this.flashTimer = 0;
    this.announce = '';
    this.announceTimer = 0;
    this.hitKinds = [];
  }

  startRun() {
    this.resetRun();
    this.state = 'playing';
    this.sounds.ensure();
    this.sounds.gobble();
    this.announce = 'RUN! The farmer is coming!';
    this.announceTimer = 2;
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    this.bestDistance = Math.max(this.bestDistance, this.distance);
    if (escaped) this.sounds.win();
    else this.sounds.caught();
  }

  // A hazard hit: lose a life, stumble, and the farmer closes in.
  // At zero lives the farmer grabs the turkey: caught.
  hitHazard(x, y, kind) {
    if (this.turkey.invulnTimer > 0 || this.dashTimer > 0) return;
    this.lives -= 1;
    this.hitKinds.push(kind + '@' + Math.floor(this.distance) + 'm:' +
      this.turkey.pose + ':g' + (this.turkey.grounded ? 1 : 0) +
      ':d' + Math.round(x - this.turkey.x));
    this.turkey.stumble();
    this.farmer.closeIn(HIT_GAP_PENALTY);
    this.world.burst(x, y, '#ff5a3c', 16);
    this.sounds.hit();
    this.flashTimer = 0.3;
    if (this.lives <= 0) {
      this.lives = 0;
      this.endRun(false);
    }
  }

  dash() {
    if (this.dash <= 0 || this.dashTimer > 0) return false;
    this.dash -= 1;
    this.dashTimer = 0.55;
    this.turkey.invulnTimer = Math.max(this.turkey.invulnTimer, 0.6);
    this.farmer.fallBack(DASH_GAP_BONUS);
    this.world.burst(this.turkey.x - 30, this.turkey.y - 40, '#ffd700', 12);
    this.sounds.dash();
    return true;
  }

  tryHide() {
    if (this.state !== 'playing') return false;
    if (this.turkey.pose === 'hide') return false;
    const near = this.world.nearestBaleAhead(this.turkey.x);
    if (near === null) return false;
    if (this.turkey.hide(this.sounds)) {
      this.farmer.startSearch();
      this.sounds.alarm();
      this.announce = 'Hiding... the farmer is searching!';
      this.announceTimer = 1.6;
      return true;
    }
    return false;
  }

  handleClicks() {
    for (const click of this.input.takeClicks()) {
      if (this.state === 'title') {
        if (click.x > VIEW_W / 2 - 130 && click.x < VIEW_W / 2 + 130 &&
            click.y > 526 && click.y < 594) {
          this.sounds.click();
          this.startRun();
        }
        continue;
      }
      if (this.state === 'caught' || this.state === 'escaped') {
        if (click.x > VIEW_W / 2 - 150 && click.x < VIEW_W / 2 + 150 &&
            click.y > 466 && click.y < 534) {
          this.sounds.click();
          this.startRun();
        }
        continue;
      }
      // Playing: touch buttons.
      for (const b of TOUCH_BUTTONS) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          if (b.id === 'jump') this.turkey.jump(this.sounds);
          if (b.id === 'slide') this.turkey.slide(this.sounds);
          if (b.id === 'dash') this.dash();
        }
      }
      if (this.hidePrompt && click.x >= 500 && click.x <= 780 && click.y >= 636 && click.y <= 692) {
        this.tryHide();
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.announceTimer > 0) this.announceTimer -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;

    if (this.input.wasPressed('mute')) {
      const muted = this.sounds.toggleMute();
      this.announce = muted ? 'Sound off' : 'Sound on';
      this.announceTimer = 1;
    }

    if (this.state === 'title') {
      if (this.input.wasPressed('start') || this.input.wasPressed('jump')) {
        this.startRun();
      }
      this.handleClicks();
      return;
    }

    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.wasPressed('restart') || this.input.wasPressed('start') ||
          this.input.wasPressed('jump')) {
        this.startRun();
      }
      this.handleClicks();
      return;
    }

    // Playing.
    if (this.input.wasPressed('pause')) {
      this.paused = !this.paused;
      this.announce = this.paused ? 'Paused — P to resume' : '';
      this.announceTimer = this.paused ? 999 : 0;
    }
    if (this.paused) {
      this.handleClicks();
      return;
    }
    if (this.input.wasPressed('restart')) {
      this.startRun();
      return;
    }
    this.handleClicks();

    if (this.input.wasPressed('jump')) this.turkey.jump(this.sounds);
    if (this.input.wasPressed('slide')) this.turkey.slide(this.sounds);
    if (this.input.wasPressed('hide')) this.tryHide();
    if (this.input.wasPressed('dash')) this.dash();

    const hidden = this.turkey.pose === 'hide';
    const speed = this.speed;

    // Distance + score tick up with every metre run.
    if (!hidden) {
      const before = this.distance;
      this.distance += (speed * dt) / 9;
      this.score += Math.floor(this.distance) - Math.floor(before);
    }

    // Stage change: harder, faster, and the farmer surges.
    const nextStage = stageFor(this.distance);
    if (nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.farmer.closeIn(STAGE_SURGE);
      this.sounds.stageClear();
      this.announce = nextStage === 1
        ? 'Dusk falls — the barn is ahead!'
        : 'The kitchen! Watch the ovens!';
      this.announceTimer = 2;
    }

    this.turkey.update(dt);
    this.world.update(dt, this.distance, this.stageIndex, speed, hidden);
    this.farmer.update(dt, hidden, speed);

    // The bale slid past while hiding: pop back out and run.
    if (hidden && this.world.nearestBaleAhead(this.turkey.x) === null) {
      this.turkey.unhide();
    }

    this.hidePrompt = !hidden && this.world.nearestBaleAhead(this.turkey.x) !== null;

    // Collisions: obstacles.
    const tbox = this.turkey.box;
    for (const o of this.world.obstacles) {
      const obox = this.world.obstacleBox(o);
      // A hiding turkey is behind the bale, not in front of it.
      if (hidden && o.kind === 'bale') continue;
      // Oven flames only hurt while they are on.
      if (o.kind === 'oven' && !this.world.ovenFlameOn) {
        // The iron box itself still hurts.
        const iron = { x: obox.x, y: obox.y + 40, w: obox.w, h: obox.h - 40 };
        if (boxesOverlap(tbox, iron)) this.hitHazard(o.x, this.turkey.y - 50, o.kind);
        continue;
      }
      if (boxesOverlap(tbox, obox)) this.hitHazard(o.x, this.turkey.y - 50, o.kind);
      if (this.state !== 'playing') return;
    }

    // Collisions: falling knives, and knives stuck in the ground —
    // a landed knife is a spike the turkey must jump over.
    for (const k of this.world.knives) {
      if (k.warn > 0 || k.spent) continue;
      if (k.landed) {
        const kbox = { x: k.x - 9, y: GROUND_Y - 62, w: 18, h: 62 };
        if (boxesOverlap(tbox, kbox)) {
          this.hitHazard(k.x, GROUND_Y - 40, 'knife-ground');
          k.spent = true;
        }
      } else {
        const kbox = { x: k.x - 12, y: k.y - 52, w: 24, h: 58 };
        if (boxesOverlap(tbox, kbox)) {
          this.hitHazard(k.x, k.y, 'knife-falling');
          k.landed = true;
          k.y = GROUND_Y - 8;
        }
      }
      if (this.state !== 'playing') return;
    }

    // Pickups.
    for (const p of this.world.pickups) {
      const pbox = { x: p.x - 20, y: p.y - 24, w: 40, h: 48 };
      if (boxesOverlap(tbox, pbox)) {
        p.taken = true;
        if (p.kind === 'corn') {
          this.corn += 1;
          this.score += CORN_SCORE;
          this.sounds.pickup();
          this.world.burst(p.x, p.y, '#ffd94d', 8);
        } else {
          this.dash = Math.min(MAX_DASH, this.dash + 1);
          this.score += FEATHER_SCORE;
          this.sounds.feather();
          this.world.burst(p.x, p.y, '#ffd700', 12);
        }
      }
    }
    this.world.pickups = this.world.pickups.filter((p) => !p.taken);

    // The farmer catches the turkey.
    if (this.farmer.caught) {
      this.endRun(false);
      return;
    }

    // The forest gate: freedom.
    if (this.distance >= ESCAPE_DISTANCE) {
      this.endRun(true);
    }
  }

  render() {
    const stage = this.stage;
    drawBackground(ctx, stage, this.distance, this.time);

    // Forest gate at the end of the kitchen.
    const gateX = this.world.gateX;
    if (gateX !== null && this.state === 'playing') drawGate(ctx, gateX, this.time);

    // Knife telegraph first (under everything), then pickups,
    // obstacles, farmer, turkey, particles.
    if (this.world.knifeWarning) {
      drawKnife(ctx, null, this.world.knifeWarning);
    }
    for (const p of this.world.pickups) drawPickup(ctx, p);

    const hidingBale = this.turkey.pose === 'hide'
      ? this.world.obstacles.find((o) => o.kind === 'bale' &&
          Math.abs(o.x - this.turkey.x) < 120)
      : null;

    for (const o of this.world.obstacles) {
      if (o === hidingBale) continue; // drawn after the turkey
      drawObstacle(ctx, o, this.world.ovenFlameOn);
    }
    for (const k of this.world.knives) drawKnife(ctx, k, null);

    // On the title screen the farmer stays offstage: the turkey
    // stands alone in the farmyard until the run starts.
    if (this.state !== 'title') this.farmer.draw(ctx, this.time);
    this.turkey.draw(ctx, this.time);
    if (hidingBale) drawObstacle(ctx, hidingBale, this.world.ovenFlameOn);
    drawParticles(ctx, this.world.particles);

    if (this.state === 'playing') {
      drawHUD(ctx, this);
      // Hide hint above the turkey when a bale is near.
      if (this.hidePrompt) {
        ctx.fillStyle = '#ffd94d';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Press H to hide!', this.turkey.x, this.turkey.y - 120);
      }
      if (this.announceTimer > 0 && this.announce) {
        ctx.fillStyle = 'rgba(20, 16, 10, 0.7)';
        const w = ctx.measureText(this.announce).width + 36;
        ctx.beginPath();
        ctx.roundRect((VIEW_W - w) / 2, 92, w, 40, 10);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.announce, VIEW_W / 2, 113);
      }
      if (this.flashTimer > 0) {
        ctx.fillStyle = 'rgba(210, 59, 46, 0.25)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      if (this.paused) {
        ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, VIEW_H / 2);
      }
    } else if (this.state === 'title') {
      drawTitle(ctx, this, this.time);
    } else {
      drawEnd(ctx, this, this.time);
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this.lastNow || now)) / 1000 || 0.016);
    this.lastNow = now;
    if (!this.staged) this.update(dt);
    this.render();
    this.input.endFrame();
  }
}

const game = new Game();
window.__gobble = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot);
  // One deterministic render, then keep the frame alive so a
  // headless screenshot catches the finished tableau.
  game.render();
  requestAnimationFrame(() => game.render());
} else if (params.get('autotest') === '1') {
  runAutotest(game);
} else {
  const loop = (now) => {
    game.frame(now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Headless self-test: drive the real game loop with a simple
// auto-player (jump when an obstacle is near, dash when the farmer
// closes in, hide when a bale is near and danger is high), then
// report what actually happened into the DOM for --dump-dom.
function runAutotest(game) {
  game.startRun();
  const log = [];
  let jumps = 0;
  let hides = 0;
  let hiddenSteps = 0;
  let dashes = 0;
  let hits = 0;
  let lastLives = game.lives;
  const dt = 1 / 60;
  let steps = 0;
  let prevGap = game.farmer.gap;
  for (steps = 0; steps < 60 * 120 && game.state === 'playing'; steps++) {
    // Auto-player: look at the nearest obstacle ahead, and at any
    // knife stuck in the ground ahead, and react like a player.
    let nearest = null;
    for (const o of game.world.obstacles) {
      const d = o.x - game.turkey.x;
      if (d > -20 && d < 320 && (!nearest || d < nearest.d)) nearest = { o, d };
    }
    let knifeAhead = null;
    for (const k of game.world.knives) {
      if (!k.landed || k.spent) continue;
      const d = k.x - game.turkey.x;
      if (d > 0 && d < 200 && (!knifeAhead || d < knifeAhead)) knifeAhead = d;
    }
    if (nearest) {
      // Hide only when the farmer is close, the turkey is grounded,
      // and no other hazard is right behind the bale.
      let coastClear = true;
      for (const o of game.world.obstacles) {
        const d = o.x - game.turkey.x;
        if (o !== nearest.o && d > 160 && d < 460) coastClear = false;
      }
      if (nearest.o.kind === 'bale' && game.farmer.danger > 0.35 &&
          nearest.d < 150 && game.turkey.pose !== 'hide' &&
          game.turkey.grounded && coastClear) {
        if (game.tryHide()) hides += 1;
      } else if (nearest.o.kind === 'branch' && nearest.d < 110 &&
          game.turkey.grounded && game.turkey.pose === 'run') {
        game.turkey.slide(game.sounds);
      } else if (game.turkey.grounded && game.turkey.pose !== 'hide' &&
          nearest.o.kind !== 'branch') {
        // Jump timing is per hazard: jump late enough that the turkey
        // is still above the hazard while it passes underneath, and
        // early enough to clear it. A jump's above-the-hazard window
        // is ~0.7 s, so the trigger sits ~105-165 px out, further
        // for the pumpkin because it rolls toward the turkey, and
        // tightest for the wide oven.
        const trigger = nearest.o.kind === 'pumpkin' ? 185
          : nearest.o.kind === 'bale' ? 105
          : nearest.o.kind === 'oven' ? 110
          : 125;
        if (nearest.d < trigger && nearest.d > -20) {
          if (game.turkey.jump(game.sounds)) jumps += 1;
        }
      }
    }
    if (knifeAhead !== null && knifeAhead < 150 && game.turkey.grounded &&
        game.turkey.pose !== 'hide') {
      if (game.turkey.jump(game.sounds)) jumps += 1;
    }
    if (game.farmer.danger > 0.8 && game.dash > 0) {
      if (game.dash()) dashes += 1;
    }
    game.update(dt);
    game.input.endFrame();
    if (game.turkey.pose === 'hide') hiddenSteps += 1;
    if (game.lives < lastLives) {
      hits += 1;
      lastLives = game.lives;
    }
    if (game.farmer.gap < prevGap - 40) prevGap = game.farmer.gap;
    if (steps % 600 === 0) {
      log.push(Math.floor(game.distance) + 'm/s' + game.score + '/l' + game.lives);
    }
  }
  game.render();
  const result = {
    state: game.state,
    steps,
    seconds: (steps / 60).toFixed(1),
    distance: Math.floor(game.distance),
    score: game.score,
    lives: game.lives,
    corn: game.corn,
    jumps,
    hides,
    hiddenSteps,
    dashes,
    hits,
    stage: game.stage.name,
    farmerGap: Math.floor(game.farmer.gap),
    hitKinds: game.hitKinds,
    log: log.join(' '),
  };
  document.title = 'AUTOTEST ' + JSON.stringify(result);
  const div = document.createElement('div');
  div.id = 'autotest';
  div.textContent = JSON.stringify(result);
  document.body.appendChild(div);
}
