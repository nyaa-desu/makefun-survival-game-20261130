// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the vale's layout. ?shot=cover|title|day|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot. Clicking a recipe row in the right-hand panel crafts it; clicking a
// node while standing close gathers it.
import { BEST_KEY, FIELD, RECIPES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DUSK, EVENT_DAWN, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_EAT_BERRIES, ACTION_EAT_MEAL, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { canCraft, craft, eat } from './craft.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { isDay } from './daynight.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best day then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasNight = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Survive 7 days and light the signal fire.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.day > best) {
      best = world.state.day;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    announce(won ? `Rescued on day ${world.state.day}.` : `Game over on day ${world.state.day}. Best day ${best}.`);
  }

  /** A click on a recipe row crafts it; a click elsewhere is a confirm on menus. */
  function clickRecipe() {
    const rect = canvas.getBoundingClientRect();
    const scale = FIELD.width / rect.width;
    const mouse = input.mouse();
    const x = mouse.x * scale;
    const y = mouse.y * scale;
    if (x < FIELD.width - 264 || x > FIELD.width - 14 || y < 108 || y > 108 + RECIPES.length * 28) return false;
    const index = Math.floor((y - 108) / 28);
    const recipe = RECIPES[index];
    if (recipe === undefined) return false;
    const check = canCraft(world.state, recipe);
    if (!check.ok) {
      audio.denied();
      world.logLine(`${recipe.name}: ${check.why}.`);
      return true;
    }
    const line = craft(world.state, recipe);
    if (recipe.id === 'meal') world.state.mealsCooked += 1;
    world.logLine(line);
    audio.craft();
    announce(line);
    return true;
  }

  function handleActions() {
    const actions = input.takeActions();
    const craftIndex = input.takeCraft();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.logLine(muted ? 'Sound muted (M to unmute).' : 'Sound on.');
    }
    if (actions & ACTION_EAT_BERRIES && screen === SCREEN_PLAY) {
      const line = eat(world.state, 'berries');
      if (line !== '') {
        world.logLine(line);
        audio.pickup();
      } else audio.denied();
    }
    if (actions & ACTION_EAT_MEAL && screen === SCREEN_PLAY) {
      const line = eat(world.state, 'meal');
      if (line !== '') {
        world.logLine(line);
        audio.pickup();
      } else audio.denied();
    }
    if (craftIndex >= 0 && craftIndex < RECIPES.length && screen === SCREEN_PLAY) {
      const recipe = RECIPES[craftIndex];
      const check = canCraft(world.state, recipe);
      if (!check.ok) {
        audio.denied();
        world.logLine(`${recipe.name}: ${check.why}.`);
      } else {
        const line = craft(world.state, recipe);
        if (recipe.id === 'meal') world.state.mealsCooked += 1;
        world.logLine(line);
        audio.craft();
        announce(line);
      }
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) clickRecipe();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen is a living backdrop, not a running game: only the clock
      // advances, so the pines sway and the embers flicker while Mara waits.
      world.state.elapsed += STEP;
      return;
    }
    const attack = input.takeAttack();
    const events = world.step(STEP, input.move(), input.sprinting(), input.gathering(), attack);
    if (events & EVENT_GATHER) audio.chop();
    if (events & EVENT_HIT) {
      audio.bite();
      announce(`Mara was hit. Health ${Math.ceil(world.state.player.health)}.`);
    }
    if (events & EVENT_DUSK) {
      audio.dusk();
      audio.startNightPad();
      announce('Night falls. The Ashjackals are hunting.');
    }
    if (events & EVENT_DAWN) {
      audio.dawn();
      audio.stopNightPad();
      announce(`Dawn of day ${world.state.day}.`);
    }
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
    const night = !isDay(world.state.dayTime);
    if (wasNight && !night) audio.stopNightPad();
    wasNight = night;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting jackals hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
