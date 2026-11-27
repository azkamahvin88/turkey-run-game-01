// Gobble Dash — the turkey player.
// One job: the turkey's physics (run / jump / slide / hide), its
// collision box, and drawing it. The turkey never moves right on
// screen; the world scrolls past it while it runs in place.

import { GRAVITY, GROUND_Y, JUMP_VELOCITY, TURKEY_X } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY_X;
    // y is the turkey's FEET position.
    this.y = GROUND_Y;
    this.vy = 0;
    this.pose = 'run'; // run | jump | slide | hide
    this.slideTimer = 0;
    this.hideTimer = 0;
    this.invulnTimer = 0;
    this.animTime = 0;
    this.stumbleTimer = 0;
    this.grounded = true;
  }

  get width() {
    return this.pose === 'slide' ? 92 : 62;
  }

  get height() {
    if (this.pose === 'slide') return 46;
    if (this.pose === 'hide') return 52;
    return 84;
  }

  // Collision box, slightly forgiving so near-misses feel fair.
  get box() {
    const w = this.width - 14;
    const h = this.height - 8;
    return { x: this.x - w / 2, y: this.y - h, w, h };
  }

  jump(sounds) {
    if (this.pose === 'hide') return false;
    if (!this.grounded) return false;
    this.vy = JUMP_VELOCITY;
    this.grounded = false;
    this.pose = 'jump';
    this.slideTimer = 0;
    if (sounds) sounds.jump();
    return true;
  }

  slide(sounds) {
    if (this.pose === 'hide') return false;
    if (!this.grounded) return false;
    this.pose = 'slide';
    this.slideTimer = 0.9;
    if (sounds) sounds.slide();
    return true;
  }

  hide(sounds) {
    if (!this.grounded) return false;
    this.pose = 'hide';
    this.hideTimer = 2.4;
    if (sounds) sounds.hide();
    return true;
  }

  unhide() {
    if (this.pose === 'hide') {
      this.pose = 'run';
      this.hideTimer = 0;
    }
  }

  stumble() {
    this.stumbleTimer = 0.55;
    this.invulnTimer = 1.6;
  }

  update(dt) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;

    if (this.pose === 'slide') {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.pose = 'run';
    }
    if (this.pose === 'hide') {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.pose = 'run';
    }

    if (!this.grounded || this.vy !== 0) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.grounded = true;
        if (this.pose === 'jump') this.pose = 'run';
      }
    }
  }

  // Draw the turkey at its current pose. All art is hand-drawn paths:
  // brown body, fanned tail, red wattle, orange beak, running legs.
  draw(ctx, time) {
    const blink = this.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(this.x, this.y);

    const runPhase = this.animTime * 13;
    const legSwing = this.grounded && this.pose === 'run' ? Math.sin(runPhase) * 10 : 0;
    const bob = this.grounded && this.pose === 'run' ? Math.abs(Math.sin(runPhase)) * -3 : 0;

    if (this.pose === 'slide') {
      this.drawSliding(ctx);
    } else if (this.pose === 'hide') {
      this.drawHiding(ctx);
    } else {
      this.drawRunning(ctx, legSwing, bob, time);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawRunning(ctx, legSwing, bob, time) {
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail fan behind the body.
    ctx.save();
    ctx.translate(-26, -46 + bob);
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.42);
      ctx.fillStyle = i === 0 ? '#8a5a2b' : '#a06a33';
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.ellipse(0, -40, 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Legs.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -26 + bob);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -26 + bob);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Body.
    ctx.fillStyle = '#9c6b30';
    ctx.beginPath();
    ctx.ellipse(2, -46 + bob, 30, 32, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5813f';
    ctx.beginPath();
    ctx.ellipse(8, -40 + bob, 20, 22, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping a little while running.
    const flap = Math.sin(this.animTime * 13) * 0.25;
    ctx.save();
    ctx.translate(0, -48 + bob);
    ctx.rotate(-0.5 + flap);
    ctx.fillStyle = '#7d5222';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck + head.
    ctx.fillStyle = '#9c6b30';
    ctx.beginPath();
    ctx.ellipse(26, -72 + bob, 10, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(30, -86 + bob, 13, 0, Math.PI * 2);
    ctx.fill();

    // Beak.
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.moveTo(40, -88 + bob);
    ctx.lineTo(54, -83 + bob);
    ctx.lineTo(40, -79 + bob);
    ctx.closePath();
    ctx.fill();

    // Wattle.
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.ellipse(38, -76 + bob, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Eye, wide with panic.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(33, -90 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(34.5, -90 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSliding(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 44, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Low, stretched body sliding under the obstacle.
    ctx.fillStyle = '#9c6b30';
    ctx.beginPath();
    ctx.ellipse(0, -22, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5813f';
    ctx.beginPath();
    ctx.ellipse(6, -26, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail sticking up at the back.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(-44, -34, 8, 20, -0.7, 0, Math.PI * 2);
    ctx.fill();
    // Head low, beak forward, determined eye.
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(42, -30, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.moveTo(52, -32);
    ctx.lineTo(64, -28);
    ctx.lineTo(52, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.ellipse(50, -20, 3.5, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(45, -34, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(46.5, -34, 2, 0, Math.PI * 2);
    ctx.fill();
    // Feet kicked up behind.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, -14);
    ctx.lineTo(-44, -4);
    ctx.stroke();
  }

  drawHiding(ctx) {
    // Crouched low behind the bale, only the head peeks over the top.
    // The bale itself is drawn over the turkey by the renderer.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9c6b30';
    ctx.beginPath();
    ctx.ellipse(0, -24, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(20, -44, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.moveTo(30, -46);
    ctx.lineTo(42, -42);
    ctx.lineTo(30, -38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(23, -48, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(24.5, -48, 2, 0, Math.PI * 2);
    ctx.fill();
    // Nervous sweat drop.
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath();
    ctx.arc(10, -56, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
