// First-person camera: yaw/pitch, smoothed step-up, head-bob, landing dip, FOV kick.
import { PLAYER } from '../data/balance.js';

export function makeCameraRig(camera) {
  camera.rotation.order = 'YXZ';
  let smoothY = null;
  return {
    baseFov: 80,
    update(p, dt) {
      if (smoothY === null) smoothY = p.y;
      smoothY = p.y > smoothY ? smoothY + (p.y - smoothY) * Math.min(1, dt * 18) : p.y;   // ease step-ups, instant falls
      const bobAmp = p.onGround ? Math.min(1, p.speedNow / PLAYER.moveSpeed) : 0;
      const bobY = Math.sin(p.bobT * 2) * 0.045 * bobAmp, bobX = Math.cos(p.bobT) * 0.03 * bobAmp;
      camera.position.set(p.x + Math.cos(p.yaw) * bobX, smoothY + PLAYER.eyeHeight + bobY - p.landKick, p.z - Math.sin(p.yaw) * bobX);
      camera.rotation.set(p.pitch, p.yaw, Math.cos(p.bobT) * 0.004 * bobAmp);
      const fov = this.baseFov + p.fovKick;
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
    reset() { smoothY = null; },
  };
}
