// Input: keyboard state plus mouse clicks, translated into world coordinates.
// The game reads this object every frame; edge-triggered actions (pass, shoot,
// tackle, switch, pause) are consumed by main.js so each press fires once.

export class InputState {
  constructor(canvas) {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.sprint = false;
    this.pressed = new Set();
    this.click = null;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    const down = (event) => {
      if (event.repeat) return;
      this.pressed.add(event.code);
      this.updateKeys(event, true);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
        event.preventDefault();
      }
    };
    const up = (event) => this.updateKeys(event, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', () => {
      this.up = this.down = this.left = this.right = this.sprint = false;
      this.pressed.clear();
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.click = {
        x: (event.clientX - rect.left - this.offsetX) / this.scale,
        y: (event.clientY - rect.top - this.offsetY) / this.scale,
      };
    });
  }

  updateKeys(event, isDown) {
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.up = isDown;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.down = isDown;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.left = isDown;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.right = isDown;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.sprint = isDown;
        break;
      default:
        break;
    }
  }

  /** True once for a key pressed since the last check; then it is consumed. */
  consume(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  /** True once for a mouse click since the last check; then it is consumed. */
  consumeClick() {
    const click = this.click;
    this.click = null;
    return click;
  }

  /** The renderer's scale/offset so clicks map back to logical coordinates. */
  setTransform(scale, offsetX, offsetY) {
    this.scale = scale;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
  }
}
