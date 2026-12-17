import { Vector3, type PerspectiveCamera } from "three";
import type { EnemyState } from "@/store/useGameStore";

type Direction = { angle: number; distance: number; role: EnemyState["role"]; count: number };

export function enemyDirections(camera: PerspectiveCamera, enemies: EnemyState[]) {
  const local = new Vector3();
  const candidates: Direction[] = [];
  const projection = camera.projectionMatrix.elements;
  camera.updateWorldMatrix(true, false);
  for (const enemy of enemies) {
    local.fromArray(enemy.position).applyMatrix4(camera.matrixWorldInverse);
    const { x, y, z } = local;
    // Test the actual screen bounds before the perspective divide reverses rear contacts.
    if (z < -camera.near && Math.abs(x * projection[0]) <= -z && Math.abs(y * projection[5]) <= -z) continue;
    // Directly behind, give a stable turn-back cue instead of flipping left/right.
    const angle = z > 0 && Math.hypot(x, y) < z * .08 ? Math.PI : Math.atan2(x, y);
    candidates.push({ angle, distance: local.length(), role: enemy.role, count: 1 });
  }
  const arrows: Direction[] = [];
  for (const candidate of candidates.sort((a, b) => a.distance - b.distance)) {
    const nearby = arrows.find(a => Math.cos(a.angle - candidate.angle) > Math.cos(Math.PI / 8));
    if (nearby) nearby.count++;
    else if (arrows.length < 5) arrows.push(candidate);
  }
  return arrows;
}
