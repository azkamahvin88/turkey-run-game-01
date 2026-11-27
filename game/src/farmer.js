// Gobble Dash — the farmer AI.
// One job: chase the turkey, search when it hides, lunge when close.
// The farmer is a GAP, not a racer: the gap shrinks when the turkey
// stumbles and grows when it dashes or runs clean. Gap hits zero and
// the turkey is caught.

import { CAUGHT_GAP, GROUND_Y, MAX_FARMER_GAP, START_FARMER_GAP } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = START_FARMER_GAP;
    this.state = 'chase'; // chase | search | lunge
    this.searchTimer = 0;
    this.lungeTimer = 0;
    this.animTime = 0;
    this.tauntTimer = 0;
  }

  get x() {
    return 240 - this.gap;
  }

  get danger() {
    return Math.max(0, Math.min(1, 1 - this.gap / MAX_FARMER_GAP));
  }

  get searching() {
    return this.state === 'search';
  }

  startSearch() {
    this.state = 'search';
    this.searchTimer = 2.2;
    this.tauntTimer = 0;
  }

  // Called when the turkey stumbles into a hazard: the farmer smells
  // blood and closes in fast.
  closeIn(amount) {
    this.gap = Math.max(CAUGHT_GAP - 4, this.gap - amount);
  }

  // Called when the turkey dashes or runs clean: breathing room.
  fallBack(amount) {
    this.gap = Math.min(MAX_FARMER_GAP, this.gap + amount);
  }

  update(dt, turkeyHidden, speed) {
    this.animTime += dt;
    if (this.tauntTimer > 0) this.tauntTimer -= dt;

    if (this.state === 'search') {
      this.searchTimer -= dt;
      if (this.searchTimer <= 0) {
        this.state = 'chase';
        // He gives up looking and the turkey slipped further ahead.
        this.fallBack(70);
      }
      return;
    }

    if (this.state === 'lunge') {
      this.lungeTimer -= dt;
      this.gap -= speed * 0.55 * dt;
      if (this.lungeTimer <= 0) this.state = 'chase';
      return;
    }

    // Chase: a clean run slowly opens the gap; the farmer never
    // drifts further than the cap, so the threat never fully leaves.
    if (!turkeyHidden) {
      this.gap = Math.min(MAX_FARMER_GAP, this.gap + 5 * dt);
    }
    if (this.gap < 95) {
      this.state = 'lunge';
      this.lungeTimer = 0.5;
      this.tauntTimer = 0.9;
    }
  }

  get caught() {
    return this.gap <= CAUGHT_GAP;
  }

  // Draw the farmer: straw hat, red shirt, blue overalls, pitchfork,
  // and a very determined moustache. Big on screen so the chase reads.
  draw(ctx, time) {
    const x = this.x;
    const y = GROUND_Y;
    const runPhase = this.animTime * 11;
    const legSwing = this.state === 'search' ? 0 : Math.sin(runPhase) * 12;
    const bob = this.state === 'search' ? 0 : Math.abs(Math.sin(runPhase)) * -3;

    ctx.save();
    ctx.translate(x, y);

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 40, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (overalls).
    ctx.strokeStyle = '#2f5da8';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -58 + bob);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -58 + bob);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();

    // Body: red shirt under blue overall straps.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(0, -84 + bob, 30, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f5da8';
    ctx.fillRect(-22, -108 + bob, 12, 40);
    ctx.fillRect(10, -108 + bob, 12, 40);
    ctx.fillRect(-22, -78 + bob, 44, 12);

    // Arms: one pumping, one gripping the pitchfork.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-24, -96 + bob);
    ctx.lineTo(-38, -70 + bob - Math.sin(runPhase) * 8);
    ctx.stroke();

    // Pitchfork, held high and menacing.
    ctx.save();
    ctx.translate(34, -70 + bob);
    ctx.rotate(0.35 + Math.sin(runPhase) * 0.06);
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.lineTo(0, -46);
    ctx.stroke();
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8, -46);
      ctx.lineTo(i * 8, -66);
      ctx.stroke();
    }
    ctx.restore();

    // Head + straw hat.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(4, -128 + bob, 17, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.ellipse(4, -120 + bob, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Angry eyes.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1, -132 + bob, 4, 0, Math.PI * 2);
    ctx.arc(10, -132 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(0, -132 + bob, 2, 0, Math.PI * 2);
    ctx.arc(11, -132 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    // Brows angled down: angry.
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -140 + bob);
    ctx.lineTo(3, -137 + bob);
    ctx.moveTo(16, -140 + bob);
    ctx.lineTo(7, -137 + bob);
    ctx.stroke();

    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(4, -142 + bob, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, -146 + bob, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b3541e';
    ctx.fillRect(-13, -148 + bob, 34, 4);

    ctx.restore();

    // Speech bubble: "?" while searching, "!" while lunging.
    if (this.state === 'search') {
      this.drawBubble(ctx, x + 10, y - 185, '?', '#ffd94d');
    } else if (this.state === 'lunge' || this.tauntTimer > 0) {
      this.drawBubble(ctx, x + 10, y - 185, '!', '#ff5a3c');
    }
  }

  drawBubble(ctx, x, y, mark, color) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 16);
    ctx.lineTo(x - 2, y + 30);
    ctx.lineTo(x + 6, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color === '#ff5a3c' ? '#d23b2e' : '#b8860b';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark, x, y + 1);
    ctx.restore();
  }
}
