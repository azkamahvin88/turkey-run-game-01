// Gobble Dash — the world: stages, obstacles, pickups, spawning.
// One job: everything the turkey runs past or into. Obstacles are
// plain objects with a kind, an x, and a collision box; the game loop
// moves them, draws them (via render) and tests collisions against
// them. Spawning is pattern-based so the run is fair: every hazard
// arrives with room to react, and every hard section pays corn.

import { ESCAPE_DISTANCE, GROUND_Y, STAGES } from './config.js';

const PATTERNS = [
  // kind, gapAfter (in METRES of run — one metre is 9 px of scroll,
  // so a 55 m gap puts the next hazard ~500 px ahead: always room
  // to react, never an empty screen). The spawner walks these in
  // order, shuffled per stage, so no two runs are identical but
  // every run is fair. A branch leaves a LONG gap after it: the
  // turkey slides for 0.9 s under it and must be able to jump the
  // next hazard after standing up.
  { kind: 'fence', gap: 54 },
  { kind: 'fence', gap: 60, cornArc: true },
  { kind: 'pumpkin', gap: 56 },
  { kind: 'bale', gap: 62 },
  { kind: 'branch', gap: 78 },
  { kind: 'fence', gap: 54, cornArc: true },
  { kind: 'pumpkin', gap: 58 },
  { kind: 'bale', gap: 64, cornLine: true },
  { kind: 'knives', gap: 70 },
  { kind: 'branch', gap: 78, cornLine: true },
  { kind: 'fence', gap: 52 },
  { kind: 'pumpkin', gap: 58, cornArc: true },
];

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.obstacles = [];
    this.pickups = [];
    this.knives = [];
    this.particles = [];
    this.nextSpawnAt = 48;
    this.patternIndex = 0;
    this.baleCountdown = 120;
    this.featherCountdown = 200;
    this.knifeWarning = null;
    this.ovenFlameOn = true;
    this.ovenTimer = 0;
    this.distance = 0;
  }

  // Deterministic shuffle seed so the autotest run is reproducible.
  shufflePatterns(seed) {
    let s = seed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = PATTERNS.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = PATTERNS[i];
      PATTERNS[i] = PATTERNS[j];
      PATTERNS[j] = tmp;
    }
  }

  obstacleBox(o) {
    switch (o.kind) {
      case 'fence':
        return { x: o.x - 34, y: GROUND_Y - 62, w: 68, h: 62 };
      case 'pumpkin':
        return { x: o.x - 30, y: GROUND_Y - 56, w: 60, h: 56 };
      case 'bale':
        return { x: o.x - 38, y: GROUND_Y - 96, w: 76, h: 96 };
      case 'branch':
        // A low branch / washing line: the turkey must SLIDE under it.
        // A running turkey (84 tall) hits it; a sliding one (46) clears.
        // The box is narrower than the leafy visual: leaves are soft.
        return { x: o.x - 60, y: GROUND_Y - 118, w: 120, h: 66 };
      case 'oven':
        // Box narrower and shorter than the iron visual: forgiving
        // hitbox, the way cartoon runners play fair. The flame jet
        // is a visual warning; the box is what hurts.
        return { x: o.x - 42, y: GROUND_Y - 96, w: 84, h: 96 };
      default:
        return { x: o.x, y: GROUND_Y - 50, w: 40, h: 50 };
    }
  }

  spawn(distance, stageIndex) {
    const spawnX = 1280 + 120;
    // A hay bale is guaranteed regularly: hiding is a core mechanic
    // and the player must always have one in reach. Counters are in
    // metres of run, spent as patterns are spawned.
    let pattern;
    if (this.baleCountdown <= 0) {
      pattern = { kind: 'bale', gap: 58, cornLine: true };
      this.baleCountdown = 260 + Math.floor(Math.random() * 120);
    } else {
      pattern = PATTERNS[this.patternIndex % PATTERNS.length];
      this.patternIndex += 1;
      this.baleCountdown -= pattern.gap;
    }

    // Kitchen swaps fences and low branches for ovens: the oven IS
    // the kitchen hazard. Hay bales stay — hiding must work in every
    // stage, and there is always a bale by the back door.
    let kind = pattern.kind;
    if (stageIndex === 2 && (kind === 'fence' || kind === 'branch')) kind = 'oven';
    if (stageIndex === 0 && kind === 'knives') kind = 'pumpkin';

    if (kind === 'knives') {
      // A falling carving knife: telegraphed by a shadow + glint,
      // lands where the turkey is ABOUT to be, so it must keep moving.
      const targetX = 240 + 260 + Math.random() * 120;
      this.knives.push({ x: targetX, y: -40, vy: 0, landed: false, warn: 0.55 });
      this.knifeWarning = { x: targetX, t: 0.55 };
    } else {
      this.obstacles.push({ kind, x: spawnX, roll: 0 });
      if (pattern.cornArc) {
        // Corn arcing over the obstacle rewards the jump.
        this.pickups.push({ kind: 'corn', x: spawnX - 70, y: GROUND_Y - 150 });
        this.pickups.push({ kind: 'corn', x: spawnX, y: GROUND_Y - 185 });
        this.pickups.push({ kind: 'corn', x: spawnX + 70, y: GROUND_Y - 150 });
      }
      if (pattern.cornLine) {
        this.pickups.push({ kind: 'corn', x: spawnX - 130, y: GROUND_Y - 60 });
        this.pickups.push({ kind: 'corn', x: spawnX - 80, y: GROUND_Y - 60 });
      }
    }

    // A golden feather shows up now and then: a dash refill, worth
    // grabbing because a dash is the only way to open a big gap.
    this.featherCountdown -= pattern.gap;
    if (this.featherCountdown <= 0) {
      this.pickups.push({ kind: 'feather', x: spawnX + 160, y: GROUND_Y - 170 });
      this.featherCountdown = 320 + Math.floor(Math.random() * 160);
    }

    this.nextSpawnAt = distance + pattern.gap + Math.random() * 12;
  }

  // The forest gate sits at ESCAPE_DISTANCE metres; one metre of
  // run is 9 px of scroll (speed px/s over speed/9 m/s), so the gate
  // slides in from the right edge only in the final stretch.
  get gateX() {
    const remaining = ESCAPE_DISTANCE - this.distance;
    if (remaining > 130) return null;
    return 240 + remaining * 9;
  }

  update(dt, distance, stageIndex, speed, turkeyHidden) {
    this.distance = distance;
    const scroll = turkeyHidden ? speed * 0.45 * dt : speed * dt;

    // Ovens breathe fire on a cycle: flame on, flame off.
    this.ovenTimer += dt;
    if (this.ovenTimer > 1.15) {
      this.ovenTimer = 0;
      this.ovenFlameOn = !this.ovenFlameOn;
    }

    if (distance >= this.nextSpawnAt && distance < ESCAPE_DISTANCE - 260) {
      this.spawn(distance, stageIndex);
    }

    for (const o of this.obstacles) {
      o.x -= scroll;
      if (o.kind === 'pumpkin') {
        // Pumpkins roll TOWARD the turkey, faster than the scroll —
        // but not so fast that a jump over the previous hazard leaves
        // no time to jump this one.
        o.x -= speed * 0.3 * dt;
        o.roll += dt * 6;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -220);

    for (const p of this.pickups) {
      p.x -= scroll;
      p.bob = Math.sin((this.distance + p.x) * 0.02) * 4;
    }
    this.pickups = this.pickups.filter((p) => p.x > -80);

    for (const k of this.knives) {
      if (k.warn > 0) {
        k.warn -= dt;
        continue;
      }
      k.vy += 2400 * dt;
      k.y += k.vy * dt;
      if (k.y >= GROUND_Y - 8) {
        k.y = GROUND_Y - 8;
        k.landed = true;
      }
    }
    this.knives = this.knives.filter((k) => !k.spent && (!k.landed || k.x > -80));
    for (const k of this.knives) if (k.landed) k.x -= scroll;

    if (this.knifeWarning) {
      this.knifeWarning.t -= dt;
      if (this.knifeWarning.t <= 0) this.knifeWarning = null;
    }

    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 900 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  burst(x, y, color, n) {
    for (let i = 0; i < (n || 12); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 220;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        life: 0.5 + Math.random() * 0.4,
        color,
        size: 3 + Math.random() * 5,
      });
    }
  }

  // Nearest hay bale ahead of the turkey, for the hide prompt.
  nearestBaleAhead(turkeyX) {
    let best = null;
    for (const o of this.obstacles) {
      if (o.kind !== 'bale') continue;
      const d = o.x - turkeyX;
      if (d > -40 && d < 170 && (!best || d < best)) best = d;
    }
    return best;
  }

  stageIndexFor(distance) {
    for (let i = 0; i < STAGES.length; i++) {
      if (distance < STAGES[i].end) return i;
    }
    return STAGES.length - 1;
  }
}
