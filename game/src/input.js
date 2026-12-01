// VOIDBLOOM — keyboard and mouse, kept in canvas (logical 1280x720) space.
// The game reads this one object; shots.js synthesises it for the autopilot.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
    mousePressed: false,
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.mousePressed = true;
    if (event.button === 2) input.pressed.add('DashMouse');
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

/** True while the key is held. */
export function keyDown(input, ...codes) {
  return codes.some((c) => input.keys.has(c));
}

/** True only on the frame the key went down; call once per frame per code. */
export function keyPressed(input, ...codes) {
  return codes.some((c) => input.pressed.has(c));
}

/** Clear the edge-triggered sets at the end of each frame. */
export function endFrame(input) {
  input.pressed.clear();
  input.mousePressed = false;
}

/** The move vector from WASD / arrows, normalised. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (keyDown(input, 'KeyA', 'ArrowLeft')) x -= 1;
  if (keyDown(input, 'KeyD', 'ArrowRight')) x += 1;
  if (keyDown(input, 'KeyW', 'ArrowUp')) y -= 1;
  if (keyDown(input, 'KeyS', 'ArrowDown')) y += 1;
  const len = Math.hypot(x, y);
  if (len > 0) {
    x /= len;
    y /= len;
  }
  return { x, y };
}
