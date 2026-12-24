/** The clock of the living skins. time runs them; kill is raised by a kill and dies away. */
export const SKIN = { time: { value: 0 }, kill: { value: 0 }, shot: { value: 0 }, fold: { value: 0 }, burn: { value: 0 } };
export function tickSkins(dt) { SKIN.time.value += dt; SKIN.kill.value *= Math.exp(-1.6 * dt); SKIN.shot.value *= Math.exp(-9 * dt); }
/** A shot or a blow: jaws snap, ribs open, whatever floats is thrown off. */
export function jolt(k = 1) { SKIN.shot.value = Math.max(SKIN.shot.value, k); }
export function feedSkin(k = 0.35) { SKIN.kill.value = Math.min(1, SKIN.kill.value + k); }
