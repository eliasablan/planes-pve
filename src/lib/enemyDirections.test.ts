import { expect, test } from "bun:test";
import { PerspectiveCamera } from "three";
import type { EnemyState } from "@/store/useGameStore";
import { enemyDirections } from "./enemyDirections";

function enemy(...position: EnemyState["position"]): EnemyState {
  return { id: position.join(","), role: "fighter", hp: 65, maxHp: 65, heading: 0, position };
}

test("arrows follow camera FOV and roll, hiding aircraft already in view", () => {
  const camera = new PerspectiveCamera(90, 2, 1, 5000);
  expect(enemyDirections(camera, [enemy(150, 0, -100)])).toHaveLength(0);
  const right = enemy(250, 0, -100);
  expect(enemyDirections(camera, [right])[0].angle).toBeCloseTo(Math.PI / 2);
  camera.rotation.z = Math.PI / 2;
  expect(Math.abs(enemyDirections(camera, [right])[0].angle)).toBeCloseTo(Math.PI);
});

test("distant contacts and rear groups retain their turn direction and nearest range", () => {
  const camera = new PerspectiveCamera(70, 1.6);
  const arrows = enemyDirections(camera, [enemy(0, 0, 90), enemy(-2, -15, 80), enemy(-400, 0, 1500)]);
  expect(arrows).toHaveLength(2);
  expect(arrows[0].count).toBe(2);
  expect(arrows[0].distance).toBeLessThan(90);
  expect(arrows[1].angle).toBeCloseTo(-Math.PI / 2);
});
