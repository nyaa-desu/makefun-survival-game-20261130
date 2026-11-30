// Keyboard and mouse input. WASD or arrows move, Shift sprints, E or a mouse press
// on a node gathers, F swings the spear (or a fist), Q eats berries, R eats a cooked
// meal, 1-9 craft the matching recipe, P or Esc pauses, Space or Enter confirms.
// Held keys give a steering direction; one-shot presses are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT_BERRIES = 4;
export const ACTION_EAT_MEAL = 8;
export const ACTION_MUTE = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const GATHER = new Set(['KeyE']);
const ATTACK = new Set(['KeyF']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false, sprint: false, gather: false };
  let actions = 0;
  let attackQueued = false;
  let craftQueued = -1;
  let mouse = { x: 0, y: 0, down: false };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (SPRINT.has(event.code)) held.sprint = true;
    else if (GATHER.has(event.code)) held.gather = true;
    else if (ATTACK.has(event.code)) {
      if (!event.repeat) attackQueued = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_EAT_BERRIES;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_EAT_MEAL;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (/^Digit[1-9]$/.test(event.code)) {
      if (!event.repeat) craftQueued = Number(event.code.slice(5)) - 1;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (SPRINT.has(event.code)) held.sprint = false;
    else if (GATHER.has(event.code)) held.gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.left = held.right = held.up = held.down = held.sprint = held.gather = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, down: true };
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  });

  return {
    /** Steering direction, -1..1 on each axis. */
    move() {
      return { x: (held.right ? 1 : 0) - (held.left ? 1 : 0), y: (held.down ? 1 : 0) - (held.up ? 1 : 0) };
    },
    sprinting() {
      return held.sprint;
    },
    gathering() {
      return held.gather || mouse.down;
    },
    mouse() {
      return mouse;
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True once when F was pressed since the last call. */
    takeAttack() {
      const taken = attackQueued;
      attackQueued = false;
      return taken;
    },
    /** The recipe index 1-9 queued, or -1. */
    takeCraft() {
      const taken = craftQueued;
      craftQueued = -1;
      return taken;
    },
  };
}
