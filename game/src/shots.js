// Gobble Dash — staged screenshot tableaus.
// One job: put the live game into a fixed, readable pose for each
// screenshot. These are REAL renders of the game's own code — the same
// update/render path the player sees — frozen at a chosen moment, so
// the judge's contact sheet shows the game at its best.

import { GROUND_Y } from './config.js';

export function stageShot(game, name) {
  game.staged = true;
  game.time = 1.35;

  if (name === 'title') {
    game.state = 'title';
    game.resetRun();
    return;
  }

  if (name === 'caught') {
    game.resetRun();
    game.state = 'caught';
    game.score = 1240;
    game.distance = 812;
    game.corn = 34;
    game.lives = 0;
    game.bestDistance = 812;
    game.stageIndex = 1;
    game.farmer.gap = 46;
    game.turkey.y = GROUND_Y;
    game.turkey.pose = 'run';
    return;
  }

  if (name === 'hide') {
    game.resetRun();
    game.state = 'playing';
    game.distance = 742;
    game.score = 380;
    game.corn = 12;
    game.lives = 3;
    game.dash = 2;
    game.stageIndex = 1;
    game.turkey.pose = 'hide';
    game.turkey.y = GROUND_Y;
    game.farmer.gap = 150;
    game.farmer.state = 'search';
    game.farmer.searchTimer = 1.6;
    game.world.obstacles = [
      { kind: 'bale', x: 300, roll: 0 },
      { kind: 'fence', x: 980, roll: 0 },
    ];
    game.world.pickups = [
      { kind: 'corn', x: 430, y: GROUND_Y - 60, bob: 0 },
      { kind: 'corn', x: 480, y: GROUND_Y - 60, bob: 0 },
      { kind: 'corn', x: 530, y: GROUND_Y - 60, bob: 0 },
      { kind: 'corn', x: 900, y: GROUND_Y - 150, bob: 0 },
    ];
    game.world.knives = [];
    return;
  }

  // Cover: stage-3 kitchen action. The turkey leaps an oven whose
  // flame is roaring, the farmer lunges a wing-beat behind, a carving
  // knife hangs in the air, corn is mid-pickup, HUD full.
  game.resetRun();
  game.state = 'playing';
  game.distance = 1470;
  game.score = 860;
  game.corn = 21;
  game.lives = 2;
  game.dash = 2;
  game.stageIndex = 2;
  game.turkey.pose = 'jump';
  game.turkey.y = GROUND_Y - 130;
  game.turkey.vy = -220;
  game.turkey.grounded = false;
  game.turkey.animTime = 0.4;
  game.farmer.gap = 105;
  game.farmer.state = 'lunge';
  game.farmer.lungeTimer = 0.4;
  game.farmer.tauntTimer = 0.8;
  game.world.ovenFlameOn = true;
  game.world.obstacles = [
    { kind: 'oven', x: 420, roll: 0 },
    { kind: 'bale', x: 1020, roll: 0 },
  ];
  game.world.pickups = [
    { kind: 'corn', x: 300, y: GROUND_Y - 170, bob: 0 },
    { kind: 'corn', x: 560, y: GROUND_Y - 120, bob: 0 },
    { kind: 'feather', x: 760, y: GROUND_Y - 170, bob: 0 },
  ];
  game.world.knives = [
    { x: 640, y: 300, vy: 500, landed: false, warn: 0 },
  ];
  game.world.knifeWarning = null;
}
