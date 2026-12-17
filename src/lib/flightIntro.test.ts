import { expect, test } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { applySpeedCamera, FLIGHT_MODEL } from "./flightFrame";
import { countdownAt, frameApproach, INTRO_SECONDS } from "./flightIntro";

test("the countdown runs once and ends at handoff", () => {
  const digits = Array.from({ length: 241 }, (_, frame) => countdownAt(frame / 60));
  expect([...new Set(digits)]).toEqual([3, 2, 1, 0]);
  expect(countdownAt(INTRO_SECONDS - .001)).toBe(1);
  expect(countdownAt(INTRO_SECONDS)).toBe(0);
});

test("orbit passes the nose and both sides before settling into the cruise camera", () => {
  const camera = new PerspectiveCamera(75, 16 / 9);
  frameApproach(camera, 0, false);
  expect(camera.position.x).toBeLessThan(0);
  expect(camera.position.z).toBeLessThan(0);
  frameApproach(camera, INTRO_SECONDS / 2, false);
  expect(camera.position.x).toBeGreaterThan(0);
  const cruise = new PerspectiveCamera();
  cruise.position.y = 2;
  applySpeedCamera(cruise, FLIGHT_MODEL.cruiseSpeed);
  for (const reduced of [false, true]) {
    frameApproach(camera, reduced ? 0 : INTRO_SECONDS, reduced);
    expect(camera.position.distanceTo(cruise.position)).toBeCloseTo(0);
    expect(camera.fov).toBeCloseTo(cruise.fov);
    expect(camera.getWorldDirection(new Vector3()).z).toBeCloseTo(-1);
  }
});
