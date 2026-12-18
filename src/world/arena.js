// Stage 1: procedural dungeon arena (walls, columns, mounds, platforms, fresco vault).
// Stage 0: minimal test arena so the pipeline renders something real.
import * as THREE from 'three';
export const ARENA = { half: 60, wallH: 26 };
export function buildArena(scene) {
  const colliders = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA.half * 2, ARENA.half * 2),
    new THREE.MeshStandardMaterial({ color: 0x2a2730, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const colGeo = new THREE.CylinderGeometry(1.4, 1.6, ARENA.wallH, 8);
  const colMat = new THREE.MeshStandardMaterial({ color: 0x3b3640, roughness: 0.9, flatShading: true });
  const cols = new THREE.InstancedMesh(colGeo, colMat, 16); const m = new THREE.Matrix4(); let i = 0;
  for (let x = -36; x <= 36; x += 24) for (let z = -36; z <= 36; z += 24) {
    m.makeTranslation(x, ARENA.wallH / 2, z); cols.setMatrixAt(i++, m); colliders.push({ type: 'cyl', x, z, r: 1.6 });
  }
  scene.add(cols);
  return { colliders };
}
