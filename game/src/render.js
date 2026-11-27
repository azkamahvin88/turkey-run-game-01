// Gobble Dash — rendering.
// One job: everything the player SEES. Backgrounds per stage, scenery,
// obstacles, pickups, the HUD, title and end screens, and the on-screen
// buttons. The game objects own their state; this file only draws.

import { GROUND_Y, STAGES, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, stage, distance, time) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.55, stage.skyMid);
  sky.addColorStop(1, stage.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Sun / moon with a soft glow, kept clear of the kitchen windows.
  const sunX = 1150;
  const sunY = stage.night ? 110 : 120;
  ctx.fillStyle = stage.sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
  ctx.fill();
  if (stage.night) {
    ctx.fillStyle = stage.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 10, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds drift slowly.
  ctx.fillStyle = stage.cloud;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 - distance * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 7, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax hills.
  ctx.fillStyle = stage.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + distance * 0.25;
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin(wx * 0.006) * 46);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = stage.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + distance * 0.5;
    ctx.lineTo(x, GROUND_Y - 34 - Math.sin(wx * 0.009 + 2) * 22);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  drawScenery(ctx, stage, distance, time);

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
  // Grass tufts / dirt clumps scrolling past.
  ctx.fillStyle = stage.groundDark;
  for (let i = 0; i < 22; i++) {
    const gx = ((i * 173 - distance * 1.0) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.ellipse(gx, GROUND_Y + 62, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = stage.dirt;
  for (let i = 0; i < 12; i++) {
    const gx = ((i * 271 - distance) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.ellipse(gx, GROUND_Y + 34, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScenery(ctx, stage, distance, time) {
  if (stage.name === 'FARMYARD') {
    // Red barn on the horizon.
    const bx = 900 - ((distance * 0.35) % 1600);
    drawBarn(ctx, bx, GROUND_Y, 1);
    // Fence posts marching past.
    ctx.fillStyle = '#8a6a42';
    for (let i = 0; i < 14; i++) {
      const fx = ((i * 97 - distance) % 1400 + 1400) % 1400 - 60;
      ctx.fillRect(fx, GROUND_Y - 46, 8, 46);
    }
    ctx.fillRect(0, GROUND_Y - 40, VIEW_W, 5);
    // Autumn trees.
    for (let i = 0; i < 4; i++) {
      const tx = ((i * 433 - distance * 0.6) % 1500 + 1500) % 1500 - 100;
      drawTree(ctx, tx, GROUND_Y, ['#e2703a', '#d9a441', '#c94f3d'][i % 3]);
    }
  } else if (stage.name === 'BARN DUSK') {
    const bx = 700 - ((distance * 0.35) % 1600);
    drawBarn(ctx, bx, GROUND_Y, 0.9);
    // Fireflies at dusk.
    ctx.fillStyle = 'rgba(255, 230, 120, 0.9)';
    for (let i = 0; i < 14; i++) {
      const fx = ((i * 211 - distance * 0.7) % 1400 + 1400) % 1400 - 60;
      const fy = 420 + Math.sin(time * 2 + i * 1.7) * 26 + (i % 5) * 22;
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Silo.
    const sx = 1150 - ((distance * 0.4) % 1600);
    ctx.fillStyle = '#6a6a72';
    ctx.fillRect(sx, GROUND_Y - 190, 70, 190);
    ctx.fillStyle = '#8a8a92';
    ctx.beginPath();
    ctx.ellipse(sx + 35, GROUND_Y - 190, 35, 16, 0, Math.PI, 0);
    ctx.fill();
  } else {
    // Kitchen: warm windows, a table edge, hanging pans — the farm
    // is behind us now and the house looms ahead.
    ctx.fillStyle = 'rgba(255, 190, 90, 0.16)';
    for (let i = 0; i < 3; i++) {
      const wx = 140 + i * 380;
      ctx.fillRect(wx, 120, 130, 170);
    }
    ctx.strokeStyle = 'rgba(60, 35, 18, 0.8)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      const wx = 140 + i * 380;
      ctx.strokeRect(wx, 120, 130, 170);
      ctx.beginPath();
      ctx.moveTo(wx + 65, 120);
      ctx.lineTo(wx + 65, 290);
      ctx.moveTo(wx, 205);
      ctx.lineTo(wx + 130, 205);
      ctx.stroke();
    }
    // Hanging pots and pans.
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const px = 300 + i * 260;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 46);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#7a7a82' : '#4a4a52';
      ctx.beginPath();
      ctx.arc(px, 62, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // A checkered tablecloth edge along the bottom of the wall.
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 ? '#a33b2e' : '#f2e6cf';
      ctx.fillRect(i * 40, GROUND_Y - 26, 40, 26);
    }
  }
}

function drawBarn(ctx, x, groundY, scale) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a33b2e';
  ctx.fillRect(-90, -150, 180, 150);
  ctx.fillStyle = '#7d2a20';
  ctx.beginPath();
  ctx.moveTo(-104, -150);
  ctx.lineTo(0, -215);
  ctx.lineTo(104, -150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e6cf';
  ctx.fillRect(-14, -90, 28, 90);
  ctx.strokeStyle = '#f2e6cf';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -90);
  ctx.lineTo(14, 0);
  ctx.moveTo(14, -90);
  ctx.lineTo(-14, 0);
  ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, x, groundY, color) {
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(x - 6, groundY - 90, 12, 90);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, groundY - 120, 46, 0, Math.PI * 2);
  ctx.arc(x - 34, groundY - 92, 30, 0, Math.PI * 2);
  ctx.arc(x + 34, groundY - 92, 30, 0, Math.PI * 2);
  ctx.fill();
}

export function drawObstacle(ctx, o, flameOn) {
  const boxY = GROUND_Y;
  if (o.kind === 'fence') {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(o.x - 34, boxY - 62, 10, 62);
    ctx.fillRect(o.x + 24, boxY - 62, 10, 62);
    ctx.fillStyle = '#a67c52';
    ctx.fillRect(o.x - 40, boxY - 58, 80, 9);
    ctx.fillRect(o.x - 40, boxY - 34, 80, 9);
    ctx.fillStyle = '#7d5a38';
    ctx.fillRect(o.x - 40, boxY - 58, 80, 3);
  } else if (o.kind === 'pumpkin') {
    ctx.save();
    ctx.translate(o.x, boxY - 28);
    ctx.rotate(o.roll || 0);
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b3541e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 11, 0, 7, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d8a3a';
    ctx.fillRect(-3, -34, 6, 10);
    ctx.restore();
  } else if (o.kind === 'bale') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, o.x - 38, boxY - 96, 76, 96, 10);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x - 38, boxY - 70);
    ctx.lineTo(o.x + 38, boxY - 70);
    ctx.moveTo(o.x - 38, boxY - 42);
    ctx.lineTo(o.x + 38, boxY - 42);
    ctx.moveTo(o.x - 38, boxY - 16);
    ctx.lineTo(o.x + 38, boxY - 16);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 230, 150, 0.5)';
    ctx.fillRect(o.x - 38, boxY - 96, 76, 12);
  } else if (o.kind === 'branch') {
    // A low branch with autumn leaves — slide under it.
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(o.x - 70, boxY - 118, 140, 12);
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath();
    ctx.moveTo(o.x - 70, boxY - 112);
    ctx.lineTo(o.x - 84, boxY - 88);
    ctx.lineTo(o.x - 56, boxY - 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.arc(o.x - 40, boxY - 100, 14, 0, Math.PI * 2);
    ctx.arc(o.x + 10, boxY - 104, 16, 0, Math.PI * 2);
    ctx.arc(o.x + 52, boxY - 98, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(o.x - 12, boxY - 96, 10, 0, Math.PI * 2);
    ctx.arc(o.x + 32, boxY - 106, 9, 0, Math.PI * 2);
    ctx.fill();
    // Hanging sign: SLIDE!
    ctx.fillStyle = '#fff3d6';
    roundRect(ctx, o.x - 26, boxY - 76, 52, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#b3541e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SLIDE!', o.x, boxY - 64);
  } else if (o.kind === 'oven') {
    // The oven: black iron box, glowing door, chimney. Its flame
    // jet fires on a cycle — jump it while the flame is off, or dash.
    ctx.fillStyle = '#3a3a42';
    roundRect(ctx, o.x - 56, boxY - 104, 112, 104, 8);
    ctx.fill();
    ctx.fillStyle = '#22222a';
    ctx.fillRect(o.x - 56, boxY - 118, 112, 16);
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.arc(o.x, boxY - 62, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(o.x, boxY - 62, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(o.x - 44, boxY - 100, 88, 8);
    if (flameOn) {
      ctx.fillStyle = 'rgba(255, 122, 47, 0.9)';
      ctx.beginPath();
      ctx.moveTo(o.x - 26, boxY - 104);
      ctx.quadraticCurveTo(o.x - 30, boxY - 168, o.x, boxY - 176);
      ctx.quadraticCurveTo(o.x + 30, boxY - 168, o.x + 26, boxY - 104);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(o.x - 14, boxY - 104);
      ctx.quadraticCurveTo(o.x - 16, boxY - 150, o.x, boxY - 156);
      ctx.quadraticCurveTo(o.x + 16, boxY - 150, o.x + 14, boxY - 104);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawKnife(ctx, k, warning) {
  if (warning) {
    // Telegraph: a red shadow + glint where the knife will land.
    ctx.fillStyle = 'rgba(210, 59, 46, 0.35)';
    ctx.beginPath();
    ctx.ellipse(warning.x, GROUND_Y + 4, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', warning.x, GROUND_Y - 150);
    return;
  }
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(0.12);
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(10, -10);
  ctx.lineTo(6, 6);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-6, 6, 12, 22);
  ctx.restore();
  if (k.landed) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(k.x, GROUND_Y + 4, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPickup(ctx, p) {
  const y = p.y + (p.bob || 0);
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(p.x, y, 12, 20, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b800';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x + i * 6, y - 6, 2.5, 14, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d8a3a';
    ctx.beginPath();
    ctx.moveTo(p.x - 8, y + 12);
    ctx.lineTo(p.x + 4, y + 26);
    ctx.lineTo(p.x + 12, y + 10);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golden feather: a dash refill, glowing so it reads at a glance.
    ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(p.x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.ellipse(p.x, y, 8, 22, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.beginPath();
    ctx.moveTo(p.x, y + 18);
    ctx.lineTo(p.x - 6, y + 34);
    ctx.lineTo(p.x + 6, y + 34);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawGate(ctx, gateX, time) {
  // The forest gate: two pines and a "FREE" banner — the win line.
  const x = gateX;
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(x - 8, GROUND_Y - 170, 14, 170);
  ctx.fillRect(x + 120 - 8, GROUND_Y - 170, 14, 170);
  drawPine(ctx, x - 40, GROUND_Y);
  drawPine(ctx, x + 152, GROUND_Y);
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(x - 8, GROUND_Y - 178, 134, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FOREST · FREE!', x + 59, GROUND_Y - 160);
  // Waving flag.
  const wave = Math.sin(time * 5) * 4;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x + 6, GROUND_Y - 210);
  ctx.lineTo(x + 44, GROUND_Y - 200 + wave);
  ctx.lineTo(x + 6, GROUND_Y - 190);
  ctx.closePath();
  ctx.fill();
}

function drawPine(ctx, x, groundY) {
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(x - 5, groundY - 60, 10, 60);
  ctx.fillStyle = '#2f7d32';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 34 + i * 7, groundY - 50 - i * 42);
    ctx.lineTo(x, groundY - 110 - i * 42);
    ctx.lineTo(x + 34 - i * 7, groundY - 50 - i * 42);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.6);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawHUD(ctx, game) {
  // Top bar: score, distance, lives, stage, dash pips, danger meter.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  roundRect(ctx, 12, 10, VIEW_W - 24, 64, 12);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SCORE ' + game.score, 30, 34);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(Math.floor(game.distance) + ' m', 30, 60);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.stage.label, VIEW_W / 2, 30);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '18px sans-serif';
  ctx.fillText('Escape at ' + 1800 + ' m', VIEW_W / 2, 56);

  // Lives as hearts.
  ctx.textAlign = 'right';
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, VIEW_W - 40 - i * 36, 34, i < game.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)');
  }

  // Dash pips.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('DASH', VIEW_W - 150, 34);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < game.dash ? '#ffd700' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 128 + i * 22, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Danger meter: how close the farmer is.
  const dw = 220;
  const dx = VIEW_W - 40 - dw;
  const dy = 58;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, dx, dy, dw, 10, 5);
  ctx.fill();
  const danger = game.farmer.danger;
  ctx.fillStyle = danger > 0.66 ? '#ff5a3c' : danger > 0.33 ? '#ff9d45' : '#7ec850';
  roundRect(ctx, dx, dy, dw * danger, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(danger > 0.66 ? 'FARMER CLOSE!' : 'FARMER', dx, dy - 10);

  // On-screen buttons (mouse / touch): jump, slide, dash, hide.
  drawTouchButtons(ctx, game);
}

function drawHeart(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.bezierCurveTo(x - 12, y - 2, x - 6, y - 12, x, y - 5);
  ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 2, x, y + 8);
  ctx.fill();
}

export const TOUCH_BUTTONS = [
  { id: 'jump', label: 'JUMP', x: 1052, y: 636, w: 100, h: 56 },
  { id: 'slide', label: 'SLIDE', x: 1160, y: 636, w: 100, h: 56 },
  { id: 'dash', label: 'DASH', x: 944, y: 636, w: 100, h: 56 },
];

function drawTouchButtons(ctx, game) {
  for (const b of TOUCH_BUTTONS) {
    const active = b.id === 'dash' && game.dash <= 0;
    ctx.fillStyle = active ? 'rgba(120,120,120,0.5)' : 'rgba(20, 16, 10, 0.6)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }
  // Hide prompt appears only beside a bale.
  if (game.hidePrompt) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.75)';
    roundRect(ctx, 500, 636, 280, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    roundRect(ctx, 500, 636, 280, 56, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H — HIDE IN THE HAY!', 640, 665);
  }
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Title block.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Thanksgiving Great Escape', VIEW_W / 2, 205);

  ctx.fillStyle = '#ffe9b0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Thanksgiving dinner is tonight — and YOU are the main course.', VIEW_W / 2, 248);
  ctx.fillText('Outrun the farmer, dodge the oven and the carving knife,', VIEW_W / 2, 276);
  ctx.fillText('and reach the forest gate. Three stages: farmyard, barn, kitchen.', VIEW_W / 2, 304);

  // Controls card.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.65)';
  roundRect(ctx, VIEW_W / 2 - 300, 330, 600, 165, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SPACE / ↑ — Jump      ↓ / S — Slide', VIEW_W / 2, 362);
  ctx.fillText('H — Hide in a hay bale      SHIFT / D — Dash (golden feather)', VIEW_W / 2, 394);
  ctx.fillText('M — Sound on/off      R — Restart      Click the buttons, too', VIEW_W / 2, 426);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '18px sans-serif';
  ctx.fillText('Corn = +10 · Golden feather = +25 and a dash · 3 lives · 1800 m to freedom', VIEW_W / 2, 458);

  // START button, gently pulsing.
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 560);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e2703a';
  roundRect(ctx, -130, -34, 260, 68, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  roundRect(ctx, -130, -34, 260, 68, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('▶  START RUN', 0, 2);
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px sans-serif';
  ctx.fillText('Best distance this session: ' + Math.floor(game.bestDistance) + ' m', VIEW_W / 2, 630);
}

export function drawEnd(ctx, game, time) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (game.state === 'escaped') {
    ctx.fillStyle = '#7ec850';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('You made it to the forest. Thanksgiving is cancelled — for you.', VIEW_W / 2, 210);
  } else {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('The farmer got you... but the farm never forgets a fast turkey.', VIEW_W / 2, 210);
  }

  // Score card.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.7)';
  roundRect(ctx, VIEW_W / 2 - 260, 250, 520, 170, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('SCORE  ' + game.score, VIEW_W / 2, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Distance: ' + Math.floor(game.distance) + ' m   ·   Corn: ' + game.corn + '   ·   Stage: ' + game.stage.name, VIEW_W / 2, 336);
  ctx.fillText('Best distance this session: ' + Math.floor(game.bestDistance) + ' m', VIEW_W / 2, 372);
  if (game.state === 'escaped') {
    ctx.fillStyle = '#7ec850';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('The forest gate is open. Run it again — faster, cleaner, richer.', VIEW_W / 2, 402);
  } else {
    ctx.fillStyle = '#ff9d45';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Tip: press H to hide in a hay bale when the farmer closes in.', VIEW_W / 2, 402);
  }

  // Restart button.
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 500);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e2703a';
  roundRect(ctx, -150, -34, 300, 68, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  roundRect(ctx, -150, -34, 300, 68, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('↻  RUN AGAIN  (R)', 0, 2);
  ctx.restore();
}
