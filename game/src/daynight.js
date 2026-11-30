// The day/night cycle: one minute per day, 36 seconds of daylight and 24 of night.
// Daylight is safe for gathering; night is when the Ashjackals hunt. The cycle also
// drives the sky: a warm dusk at dawn and dusk, deep indigo at midnight.
import { DAY_LENGTH, DAY_SECONDS, DAYS_TO_WIN } from './config.js';

/** 0 at dawn, 1 at dusk: how far through the daylight this moment is. */
export function daylightFraction(dayTime) {
  return Math.min(1, Math.max(0, dayTime / DAY_SECONDS));
}

/** True while the sun is up. */
export function isDay(dayTime) {
  return dayTime < DAY_SECONDS;
}

/** Seconds until the next dawn or dusk. */
export function secondsToChange(dayTime) {
  return isDay(dayTime) ? DAY_SECONDS - dayTime : DAY_LENGTH - dayTime;
}

/** The clock text for the HUD: DAY 3/7 — DUSK, or NIGHT 5 — 00:12 TO DAWN. */
export function clockText(day, dayTime) {
  const phase = isDay(dayTime) ? 'DAY' : 'NIGHT';
  const left = Math.ceil(secondsToChange(dayTime));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const when = isDay(dayTime) ? 'TO DUSK' : 'TO DAWN';
  return `${phase} ${day}/${DAYS_TO_WIN} — ${mm}:${ss} ${when}`;
}

/**
 * The light level, 0 (midnight) to 1 (midday): full through the day, falling to
 * darkness after dusk and rising again toward dawn. The renderer tints the world by it.
 */
export function lightLevel(dayTime) {
  if (dayTime < DAY_SECONDS) return 1;
  const night = (dayTime - DAY_SECONDS) / (DAY_LENGTH - DAY_SECONDS);
  // Darkest at midnight, lighter toward dusk and dawn: 0.62 at the edges, 0.32 at midnight.
  return 0.62 - 0.3 * Math.sin(night * Math.PI);
}
