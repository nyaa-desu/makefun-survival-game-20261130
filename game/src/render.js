// The renderer: one canvas, one art direction — Emberfall Vale at dusk, ember-orange
// light against deep indigo shadow. The world is painted in layers (sky, ridge,
// ground, nodes, fires, creatures, Mara), then a night veil with pools of firelight,
// then the HUD in the same wood-and-ember style: top bar, inventory, recipes, log.
import { FIELD, FONT, FONT_DISPLAY, PALETTE, RECIPES, RESOURCE, VALE } from './config.js';
import { clockText, lightLevel } from './daynight.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

/** Shorten `text` with an ellipsis so it fits `maxWidth` at the current font. */
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let short = text;
  while (short.length > 1 && ctx.measureText(`${short}…`).width > maxWidth) short = short.slice(0, -1);
  return `${short}…`;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Mix two hex colours by t (0 = a, 1 = b). */
function mix(hexA, hexB, t) {
  const pa = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;
  // Deterministic ground texture: speckles, tufts and embers placed once.
  const speckles = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 260; i++) speckles.push({ x: rnd() * W, y: 150 + rnd() * (FIELD.groundY - 150), r: 1 + rnd() * 3, c: rnd() });
  const tufts = [];
  for (let i = 0; i < 90; i++) tufts.push({ x: rnd() * W, y: 160 + rnd() * (FIELD.groundY - 160), h: 6 + rnd() * 8 });
  const stars = [];
  for (let i = 0; i < 90; i++) stars.push({ x: rnd() * W, y: rnd() * 150, r: 0.6 + rnd() * 1.4, tw: rnd() * Math.PI * 2 });
  // Weather: ash and embers drifting down over the vale, thicker after dark.
  const motes = [];
  for (let i = 0; i < 70; i++) {
    motes.push({ x: rnd() * W, y: rnd() * H, s: 0.8 + rnd() * 2.2, v: 12 + rnd() * 26, drift: 6 + rnd() * 18, ember: rnd() < 0.35 });
  }

  function resize() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.floor(W * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.floor(H * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(H * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(state, light) {
    const g = ctx.createLinearGradient(0, 0, 0, 200);
    if (light > 0.85) {
      g.addColorStop(0, PALETTE.daySkyTop);
      g.addColorStop(0.6, PALETTE.daySkyMid);
      g.addColorStop(1, PALETTE.daySkyLow);
    } else {
      g.addColorStop(0, PALETTE.duskSkyTop);
      g.addColorStop(0.6, PALETTE.duskSkyMid);
      g.addColorStop(1, PALETTE.duskSkyLow);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 210);
    // Stars fade in as the light dies.
    if (light < 0.6) {
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        ctx.globalAlpha = (0.6 - light) * (0.5 + 0.5 * Math.sin(s.tw + state.elapsed));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // Sun by day, moon by night, low over the ridge.
    const sunX = 180 + (state.dayTime / 60) * 920;
    if (light > 0.85) {
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.arc(sunX, 96, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
      ctx.beginPath();
      ctx.arc(sunX, 96, 58, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e8e4d8';
      ctx.beginPath();
      ctx.arc(1050, 70, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9c4b2';
      ctx.beginPath();
      ctx.arc(1042, 64, 6, 0, Math.PI * 2);
      ctx.arc(1058, 78, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cinder Ridge: the dark silhouette the signal fire must burn on.
    ctx.fillStyle = '#241a2e';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 150 - Math.sin(x / 260) * 42 - (x > 560 && x < 760 ? 26 : 0));
    ctx.lineTo(W, 210);
    ctx.closePath();
    ctx.fill();
    // The ridge's signal cairn, where the rescue fire burns.
    ctx.fillStyle = '#31263e';
    ctx.beginPath();
    ctx.moveTo(620, 128);
    ctx.lineTo(660, 128);
    ctx.lineTo(648, 108);
    ctx.lineTo(632, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    // A dark pill behind the label so it reads against bright sky and dark ridge alike.
    const label = 'CINDER RIDGE — light the signal fire here';
    const labelW = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(20, 14, 26, 0.65)';
    ctx.fillRect(480 - labelW / 2, 84, labelW, 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, 480, 98);
  }

  function drawGround(state, light) {
    const g = ctx.createLinearGradient(0, 190, 0, H);
    g.addColorStop(0, mix(PALETTE.ground, '#7a5a34', (1 - light) * 0.4));
    g.addColorStop(1, PALETTE.groundDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 190, W, H - 190);
    for (const s of speckles) {
      ctx.fillStyle = s.c < 0.7 ? 'rgba(0,0,0,0.25)' : 'rgba(255,154,60,0.35)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20, 40, 20, 0.8)';
    ctx.lineWidth = 2;
    for (const t of tufts) {
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x - 3, t.y - t.h);
      ctx.moveTo(t.x + 3, t.y);
      ctx.lineTo(t.x + 5, t.y - t.h * 0.8);
      ctx.stroke();
    }
    // The Emberfall river, a dark ribbon along the left edge.
    ctx.fillStyle = '#2c3a4d';
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.bezierCurveTo(60, 300, 20, 460, 70, 560);
    ctx.bezierCurveTo(100, 630, 40, 680, 60, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = `italic 600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('the Emberfall', 14, 420);
  }

  function drawNode(node, state) {
    const sway = Math.sin(state.elapsed * 0.8 + node.sway) * 2;
    if (node.kind === 'pine') {
      ctx.fillStyle = '#4a2e1c';
      ctx.fillRect(node.x - 4, node.y - 6, 8, 22);
      ctx.fillStyle = '#2e5233';
      for (let i = 0; i < 3; i++) {
        const w = 46 - i * 12;
        const y = node.y - 14 - i * 22;
        ctx.beginPath();
        ctx.moveTo(node.x + sway * (i + 1) * 0.3 - w / 2, y);
        ctx.lineTo(node.x + sway * (i + 1) * 0.3, y - 30);
        ctx.lineTo(node.x + sway * (i + 1) * 0.3 + w / 2, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,154,60,0.8)';
      ctx.beginPath();
      ctx.arc(node.x - 12, node.y - 34, 2.5, 0, Math.PI * 2);
      ctx.arc(node.x + 10, node.y - 52, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'boulder') {
      ctx.fillStyle = '#5d6167';
      ctx.beginPath();
      ctx.ellipse(node.x, node.y, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b9096';
      ctx.beginPath();
      ctx.ellipse(node.x - 6, node.y - 6, 12, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8d3c3';
      ctx.beginPath();
      ctx.moveTo(node.x + 8, node.y - 10);
      ctx.lineTo(node.x + 14, node.y - 2);
      ctx.lineTo(node.x + 6, node.y - 2);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'bush') {
      ctx.fillStyle = '#3d2b52';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(node.x - 16 + i * 8, node.y - 4 - (i % 2) * 6, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a6fd0';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(node.x - 14 + (i * 7) % 30, node.y - 8 - (i * 5) % 12, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#c98a3d';
      for (let i = 0; i < 4; i++) {
        const mx = node.x - 14 + i * 10;
        ctx.fillRect(mx - 2, node.y - 12, 4, 12);
        ctx.beginPath();
        ctx.arc(mx, node.y - 12, 7, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,210,60,0.7)';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 16, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (node.hits < 3 && node.kind !== 'shroom') {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hits} left`, node.x, node.y - 62);
    }
  }

  function drawFire(fire, state) {
    const flicker = Math.sin(state.elapsed * 9 + fire.x) * 3 + Math.sin(state.elapsed * 23) * 2;
    const radius = fire.signal ? 30 : 22;
    ctx.fillStyle = '#3a2a1e';
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y + 8, radius + 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d5a44';
    ctx.fillRect(fire.x - radius, fire.y + 2, radius * 2, 5);
    ctx.fillStyle = PALETTE.emberHot;
    ctx.beginPath();
    ctx.moveTo(fire.x - 10, fire.y + 2);
    ctx.lineTo(fire.x, fire.y - 26 - flicker);
    ctx.lineTo(fire.x + 10, fire.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(fire.x - 6, fire.y + 2);
    ctx.lineTo(fire.x + 2, fire.y - 16 - flicker * 0.6);
    ctx.lineTo(fire.x + 8, fire.y + 2);
    ctx.closePath();
    ctx.fill();
    if (fire.signal) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SIGNAL FIRE — RESCUE COMING', fire.x, fire.y - 44);
    }
  }

  function drawCreature(c, state) {
    const bob = Math.sin(state.elapsed * 6 + c.x) * 2;
    if (c.kind === 'jackal') {
      // Rim light so the dark hunter reads against the dark vale; a red ! when it hunts.
      ctx.strokeStyle = '#8a7a96';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 22, 11, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
      ctx.fillStyle = c.flash > 0 ? '#ff8a7a' : '#3a3340';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x + 14, c.y - 8);
      ctx.lineTo(c.x + 26, c.y - 16);
      ctx.lineTo(c.x + 26, c.y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x + 20, c.y - 14);
      ctx.lineTo(c.x + 22, c.y - 24);
      ctx.lineTo(c.x + 26, c.y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x - 20, c.y - 2);
      ctx.lineTo(c.x - 34, c.y - 12);
      ctx.lineTo(c.x - 32, c.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.arc(c.x + 22, c.y - 11, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a3c';
      ctx.font = `700 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', c.x + 36, c.y - 22);
    } else if (c.kind === 'crow') {
      ctx.fillStyle = c.flash > 0 ? '#ff8a7a' : '#1c1a20';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + bob, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const flap = Math.sin(state.elapsed * 10 + c.x) * 10;
      ctx.beginPath();
      ctx.moveTo(c.x - 6, c.y + bob);
      ctx.lineTo(c.x - 26, c.y + bob - 12 - flap);
      ctx.lineTo(c.x - 8, c.y + bob + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x + 6, c.y + bob);
      ctx.lineTo(c.x + 26, c.y + bob - 12 + flap);
      ctx.lineTo(c.x + 8, c.y + bob + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(c.x + 12, c.y + bob - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.arc(c.x + 14, c.y + bob - 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a6a52';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 30, 16, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
      ctx.fillStyle = c.flash > 0 ? '#ff8a7a' : '#4a2f22';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 30, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(c.x + 24, c.y - 6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e1d14';
      ctx.beginPath();
      ctx.moveTo(c.x + 30, c.y - 14);
      ctx.lineTo(c.x + 33, c.y - 24);
      ctx.lineTo(c.x + 36, c.y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8e4d8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(c.x + 30, c.y + 2);
      ctx.quadraticCurveTo(c.x + 38, c.y + 8, c.x + 36, c.y - 2);
      ctx.stroke();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.arc(c.x + 27, c.y - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Name + health bar for anything hurt or close.
    if (c.hp < c.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(c.x - 18, c.y - 40, 36, 5);
      ctx.fillStyle = PALETTE.health;
      ctx.fillRect(c.x - 18, c.y - 40, 36 * (c.hp / c.maxHp), 5);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(c.name, c.x, c.y - 30);
  }

  function drawPlayer(state) {
    const p = state.player;
    const bob = p.moving ? Math.sin(state.elapsed * 12) * 2 : Math.sin(state.elapsed * 2) * 1;
    // Torch glow behind the figure.
    if (state.tools.torch) {
      const g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 120);
      g.addColorStop(0, 'rgba(255,154,60,0.35)');
      g.addColorStop(1, 'rgba(255,154,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 120, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 16, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak: Mara Voss in her russet cartographer's cloak.
    ctx.fillStyle = '#8a4a2e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 22 + bob);
    ctx.lineTo(p.x - 13, p.y + 14);
    ctx.lineTo(p.x + 13, p.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a85a38';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 18 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2d8b8';
    ctx.beginPath();
    ctx.arc(p.x + p.facing * 3, p.y - 18 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Spear in hand, torch in the other.
    if (state.tools.spear) {
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + p.facing * 10, p.y + 8);
      ctx.lineTo(p.x + p.facing * 22, p.y - 26);
      ctx.stroke();
      ctx.fillStyle = '#d8d3c3';
      ctx.beginPath();
      ctx.moveTo(p.x + p.facing * 22, p.y - 30);
      ctx.lineTo(p.x + p.facing * 18, p.y - 20);
      ctx.lineTo(p.x + p.facing * 26, p.y - 20);
      ctx.closePath();
      ctx.fill();
    }
    if (state.tools.torch) {
      ctx.strokeStyle = '#6d4a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - p.facing * 10, p.y + 6);
      ctx.lineTo(p.x - p.facing * 16, p.y - 14);
      ctx.stroke();
      ctx.fillStyle = PALETTE.emberHot;
      ctx.beginPath();
      ctx.arc(p.x - p.facing * 16, p.y - 18, 5 + Math.sin(state.elapsed * 11) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Swing arc.
    if (p.swing > 0) {
      ctx.strokeStyle = `rgba(255,210,60,${p.swing * 3})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 52, p.facing > 0 ? -1.1 : Math.PI - 1.1, p.facing > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Mara Voss', p.x, p.y - 34);
  }

  function drawWeather(state, light) {
    const density = light > 0.85 ? 0.55 : 1;
    for (const m of motes) {
      const y = (m.y + state.elapsed * m.v) % H;
      const x = (m.x + Math.sin(state.elapsed * 0.7 + m.y) * m.drift + state.elapsed * 4) % W;
      ctx.globalAlpha = (m.ember ? 0.85 : 0.5) * density;
      ctx.fillStyle = m.ember ? PALETTE.ember : '#cfc8b8';
      ctx.beginPath();
      ctx.arc(x < 0 ? x + W : x, y, m.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawNightVeil(state, light) {
    if (light >= 0.95) return;
    const darkness = (1 - light) * 0.42;
    ctx.fillStyle = `rgba(10, 8, 26, ${darkness})`;
    ctx.fillRect(0, 0, W, H);
    // Pools of firelight punch through the dark.
    ctx.globalCompositeOperation = 'lighter';
    for (const fire of state.fires) {
      if (!fire.lit) continue;
      const r = fire.signal ? 260 : 170;
      const g = ctx.createRadialGradient(fire.x, fire.y, 6, fire.x, fire.y, r);
      g.addColorStop(0, 'rgba(255,154,60,0.5)');
      g.addColorStop(0.5, 'rgba(255,120,40,0.16)');
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fire.x, fire.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.tools.torch) {
      const p = state.player;
      const g = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, 150);
      g.addColorStop(0, 'rgba(255,180,80,0.4)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 150, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function bar(x, y, w, h, fraction, color, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(fraction, 0, 1), h - 2);
    ctx.strokeStyle = 'rgba(242,232,213,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 5, y + h - 4);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(36,26,18,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawHud(state) {
    const p = state.player;
    // Top bar: clock, objective, threat count.
    panel(0, 0, W, 44);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 20px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.fillText('EMBERFALL VALE', 14, 29);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(clockText(state.day, state.dayTime), W / 2, 28);
    const prowlers = state.creatures.length;
    ctx.fillStyle = prowlers > 0 ? '#ff6a5e' : PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`PROWLERS ${prowlers}  •  GATHERED ${state.gatheredTotal}  •  DRIVEN OFF ${state.drivenOff}`, W - 14, 28);
    // Objective banner.
    const obj = state.built.signal
      ? 'SIGNAL FIRE LIT — RESCUE IS COMING'
      : state.built.campfire
        ? `OBJECTIVE: light the signal fire on Cinder Ridge — WOOD ${state.inventory.wood}/8 • FLINT ${state.inventory.flint}/4`
        : 'OBJECTIVE: build a campfire — WOOD 4 • STONE 2 — then light the signal fire';
    ctx.fillStyle = 'rgba(36,26,18,0.85)';
    ctx.fillRect(0, 44, W, 24);
    ctx.fillStyle = PALETTE.emberHot;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(obj, W / 2, 61);
    // Vitals.
    bar(14, 78, 220, 18, p.health / 100, PALETTE.health, `HEALTH ${Math.ceil(p.health)}`);
    bar(14, 100, 220, 18, p.hunger / 100, PALETTE.hunger, `HUNGER ${Math.ceil(p.hunger)}`);
    bar(14, 122, 220, 18, p.stamina / 100, PALETTE.stamina, `STAMINA ${Math.ceil(p.stamina)}`);
    // Inventory (left panel): every resource with its count.
    panel(14, 150, 190, 176);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('PACK — 6 RESOURCES', 24, 170);
    let iy = 192;
    for (const [key, spec] of Object.entries(RESOURCE)) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`${spec.icon} ${spec.name}`, 24, iy);
      ctx.textAlign = 'right';
      ctx.fillText(String(state.inventory[key] ?? 0), 190, iy);
      ctx.textAlign = 'left';
      iy += 20;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`🍲 Meals ${state.inventory.meal ?? 0}  (Q berry / R meal)`, 24, iy + 2);
    // Tools row: the five tools — torch, axe, spear, snare, bandage — as owned.
    const toolsOwned =
      (state.tools.torch ? 1 : 0) + (state.tools.axe ? 1 : 0) + (state.tools.spear ? 1 : 0) +
      ((state.crafted.snare ?? 0) > 0 ? 1 : 0) + ((state.crafted.bandage ?? 0) > 0 ? 1 : 0);
    panel(14, 332, 190, 66);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`TOOLS ${toolsOwned}/5`, 24, 352);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`🔥 Torch ${state.tools.torch ? '✓' : '—'}   🪓 Axe ${state.tools.axe ? '✓' : '—'}`, 24, 372);
    ctx.fillText(`🗡 Spear ${state.tools.spear ? '✓' : '—'}   🪤 Snares ${state.snares.length}`, 24, 390);
    // Recipes (right panel): all nine, with costs and crafted counts.
    panel(W - 264, 78, 250, 302);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`CRAFT — RECIPES ${Object.keys(state.crafted).length}/9  (keys 1-9)`, W - 254, 98);
    let ry = 120;
    RECIPES.forEach((recipe, index) => {
      const cost = Object.entries(recipe.cost).map(([k, a]) => `${a} ${k}`).join(' + ');
      const crafted = state.crafted[recipe.id] ?? 0;
      ctx.fillStyle = crafted > 0 ? '#7fae5a' : PALETTE.text;
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(`${index + 1}. ${recipe.name}${crafted > 0 ? ` ✓${crafted}` : ''}`, W - 254, ry);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(fitText(ctx, `${cost} — ${recipe.blurb}`, 232), W - 254, ry + 13);
      ry += 28;
    });
    // Event log (bottom left).
    panel(14, H - 128, 430, 116);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('VALE LOG', 24, H - 108);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 12px ${FONT}`;
    state.log.forEach((line, i) => ctx.fillText(fitText(ctx, `• ${line}`, 410), 24, H - 88 + i * 17));
    // Controls (bottom right).
    ctx.fillStyle = 'rgba(36,26,18,0.85)';
    ctx.fillRect(W - 330, H - 30, 316, 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('WASD move • SHIFT sprint • E gather • F attack • 1-9 craft • P pause', W - 14, H - 14);
    ctx.textAlign = 'left';
    // Gather progress ring over the node being worked.
    const g = state.gather;
    if (g.node !== null && g.progress > 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(g.node.x, g.node.y - 40, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.emberHot;
      ctx.beginPath();
      ctx.arc(g.node.x, g.node.y - 40, 16, -Math.PI / 2, -Math.PI / 2 + g.progress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('GATHERING…', g.node.x, g.node.y - 62);
    }
    // Floating feedback.
    for (const f of state.floaters) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
    // Low-health warning.
    if (p.health <= 30 && !state.over) {
      ctx.fillStyle = `rgba(201,75,60,${0.12 + 0.08 * Math.sin(state.elapsed * 6)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff8a7a';
      ctx.font = `700 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚠ MARA IS HURT — eat, bandage, or reach the fire', W / 2, 92);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10, 8, 26, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.emberHot;
    ctx.font = `700 64px ${FONT_DISPLAY}`;
    ctx.fillText('EMBERFALL VALE', W / 2, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('Mara Voss, cartographer — stranded in the Ashwood Vale', W / 2, 258);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText('Survive 7 days • Gather 6 resources • Craft 9 recipes • Outlast 3 night prowlers', W / 2, 292);
    ctx.fillText('Light the signal fire on Cinder Ridge before dawn of day 8.', W / 2, 318);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('— PRESS SPACE OR CLICK TO BEGIN —', W / 2, 392);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('WASD move • SHIFT sprint • E gather • F attack • Q eat berries • R eat a meal • 1-9 craft • P pause', W / 2, 440);
    if (best > 0) {
      ctx.fillStyle = PALETTE.emberHot;
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(`Best run: survived to day ${best}`, W / 2, 474);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('A complete survival game — day and night, hunger and health, gathering, crafting, and things that hunt after dark.', W / 2, 620);
  }

  function drawEnd(state, won, best) {
    ctx.fillStyle = 'rgba(10, 8, 26, 0.72)';
    ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 330, 120, 660, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? PALETTE.emberHot : '#ff6a5e';
    ctx.font = `700 44px ${FONT_DISPLAY}`;
    ctx.fillText(won ? 'RESCUED — THE SIGNAL BURNED' : 'THE VALE KEPT HER', W / 2, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(
      won
        ? `Mara Voss lit the signal fire on Cinder Ridge on day ${state.day} — the rescue skiff found her by its light.`
        : state.player.health <= 0
          ? `Mara Voss fell on day ${state.day} of 7 in Emberfall Vale.`
          : `Dawn of day 8 came with no signal on the ridge — the rescue skiff never came.`,
      W / 2, 232,
    );
    const rows = [
      ['Days survived', `${state.stats.daysSurvived + (won ? 1 : 0)} / 7`],
      ['Resources gathered', `${state.gatheredTotal}  (wood ${state.gathered.wood} • stone ${state.gathered.stone} • fiber ${state.gathered.fiber} • flint ${state.gathered.flint} • berries ${state.gathered.berries} • mushrooms ${state.gathered.mushrooms})`],
      ['Recipes crafted', `${Object.keys(state.crafted).length} / 9`],
      ['Prowlers driven off', `${state.drivenOff}`],
      ['Meals cooked', `${state.mealsCooked}`],
      ['Best run (this browser)', `day ${Math.max(best, state.day)}`],
    ];
    let y = 286;
    ctx.textAlign = 'left';
    for (const [label, value] of rows) {
      ctx.fillStyle = PALETTE.ember;
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(label, W / 2 - 300, y);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 16px ${FONT}`;
      ctx.fillText(value, W / 2 - 60, y);
      y += 30;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.emberHot;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('— PRESS SPACE TO SURVIVE AGAIN —', W / 2, 520);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 8, 26, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 44px ${FONT_DISPLAY}`;
    ctx.fillText('PAUSED — THE VALE WAITS', W / 2, 340);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Press P or Space to keep surviving.', W / 2, 380);
  }

  function draw(state, screen, best) {
    const light = lightLevel(state.dayTime);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    drawSky(state, light);
    drawGround(state, light);
    for (const node of state.nodes) if (!node.spent) drawNode(node, state);
    if (state.shelter !== null) {
      ctx.fillStyle = '#5a4630';
      ctx.beginPath();
      ctx.moveTo(state.shelter.x - 34, state.shelter.y + 12);
      ctx.lineTo(state.shelter.x, state.shelter.y - 26);
      ctx.lineTo(state.shelter.x + 34, state.shelter.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Mara\u2019s Shelter', state.shelter.x, state.shelter.y - 32);
    }
    for (const snare of state.snares) {
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(snare.x, snare.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(snare.x - 12, snare.y);
      ctx.lineTo(snare.x + 12, snare.y);
      ctx.moveTo(snare.x, snare.y - 12);
      ctx.lineTo(snare.x, snare.y + 12);
      ctx.stroke();
      if (snare.caught) {
        ctx.fillStyle = '#7fae5a';
        ctx.font = `700 11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('CAUGHT!', snare.x, snare.y - 18);
      }
    }
    for (const fire of state.fires) if (fire.lit) drawFire(fire, state);
    // Sort by y so nearer things overlap farther ones.
    const actors = [...state.creatures, { player: true, y: state.player.y }];
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      if (a.player) drawPlayer(state);
      else drawCreature(a, state);
    }
    drawNightVeil(state, light);
    drawWeather(state, light);
    // A red edge flash for a third of a second after Mara is hurt.
    if (state.elapsed - state.lastHurtAt < 0.3) {
      ctx.fillStyle = `rgba(201,75,60,${0.22 * (1 - (state.elapsed - state.lastHurtAt) / 0.3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) {
      drawHud(state);
      drawEnd(state, false, best);
    }
    if (screen === SCREEN_WIN) {
      drawHud(state);
      drawEnd(state, true, best);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, resize };
}
