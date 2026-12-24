/** The clock of the living skins. time runs them; kill is raised by a kill and dies away. */
export const SKIN = { time: { value: 0 }, kill: { value: 0 } };
export function tickSkins(dt) { SKIN.time.value += dt; SKIN.kill.value *= Math.exp(-1.6 * dt); }
export function feedSkin(k = 0.35) { SKIN.kill.value = Math.min(1, SKIN.kill.value + k); }
