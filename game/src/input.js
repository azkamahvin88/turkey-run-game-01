// Gobble Dash — keyboard + mouse + touch input.
// One job: turn raw events into game actions. The game loop asks
// `wasPressed('jump')` once per frame; presses are edge-triggered and
// cleared after each frame so one keypress is exactly one action.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.touches = [];

    this.keyMap = {
      Space: 'jump',
      ArrowUp: 'jump',
      KeyW: 'jump',
      ArrowDown: 'slide',
      KeyS: 'slide',
      KeyH: 'hide',
      ShiftLeft: 'dash',
      ShiftRight: 'dash',
      KeyD: 'dash',
      KeyX: 'dash',
      Enter: 'start',
      KeyR: 'restart',
      KeyM: 'mute',
      KeyP: 'pause',
      Escape: 'pause',
    };

    window.addEventListener('keydown', (event) => {
      const action = this.keyMap[event.code];
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) this.pressed.add(action);
      this.down.add(action);
    });
    window.addEventListener('keyup', (event) => {
      const action = this.keyMap[event.code];
      if (action) this.down.delete(action);
    });
    canvas.addEventListener('mousedown', (event) => {
      this.clicks.push(this.toGameCoords(event.clientX, event.clientY));
    });
    canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      for (const touch of event.changedTouches) {
        this.clicks.push(this.toGameCoords(touch.clientX, touch.clientY));
      }
    }, { passive: false });
    // Losing the window must not leave a key stuck down.
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  toGameCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  isDown(action) {
    return this.down.has(action);
  }

  // One click per frame per button: the caller drains the queue.
  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  endFrame() {
    this.pressed.clear();
  }
}
