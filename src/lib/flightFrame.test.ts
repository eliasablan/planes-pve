import { expect, test } from "bun:test";
import { Vector3 } from "three";
import type { Controls } from "@/hooks/useControls";
import { flightRotation, flightVelocity, getFlightBasis, nextThrottle } from "./flightFrame";

const neutral: Controls = {
  throttleUp: false, throttleDown: false, brake: false,
  pitchUp: false, pitchDown: false, yawLeft: false, yawRight: false,
  rollLeft: false, rollRight: false, mouseControlEnabled: false, mouseX: 0, mouseY: 0,
  fire: false, selectMG: false, selectMissile: false,
};
const basis = getFlightBasis({ x: 0, y: 0, z: 0, w: 1 });

for (const fps of [30, 60, 120]) {
  const dt = 1 / fps;
  test(`braking reduces mouse steering only while held at ${fps} fps`, () => {
    const mouse = { ...neutral, mouseControlEnabled: true, mouseX: .8, mouseY: -.15 };
    const rotation = new Vector3();
    function hold(controls: Controls) {
      for (let i = 0; i < fps; i++) flightRotation(rotation, basis, controls, dt);
      return rotation.clone();
    }
    const normal = hold(mouse);
    const precise = hold({ ...mouse, brake: true });
    expect(precise.x / normal.x).toBeCloseTo(.32);
    expect(precise.y / normal.y).toBeCloseTo(.32);
    expect(hold(mouse).distanceTo(normal)).toBeLessThan(.001);

    const keys = { ...neutral, pitchUp: true, yawRight: true, rollLeft: true };
    const fullRate = hold(keys);
    expect(hold({ ...keys, brake: true }).distanceTo(fullRate)).toBeLessThan(.001);
  });

  test(`partial braking holds speed and full braking allows hover at ${fps} fps`, () => {
    let setting = 36;
    const velocity = basis.forward.clone().multiplyScalar(setting);
    function hold(input: Partial<Controls>, seconds: number) {
      const controls = { ...neutral, ...input };
      for (let frame = 0; frame < fps * seconds; frame++) {
        setting = nextThrottle(setting, controls, dt, velocity.length());
        flightVelocity(velocity, basis.forward, setting, controls.brake, dt);
      }
    }
    hold({ throttleUp: true }, .5);
    expect(velocity.length()).toBeGreaterThan(98);
    hold({ brake: true, throttleUp: true }, .3);
    const reduced = velocity.length();
    expect(reduced).toBeGreaterThan(0);
    expect(reduced).toBeLessThan(3);
    hold({}, .5);
    expect(velocity.length()).toBeCloseTo(reduced);
    hold({ brake: true }, .5);
    hold({}, 1);
    expect(velocity.length()).toBe(0);
    hold({ throttleDown: true }, .1);
    expect(velocity.length()).toBe(0);
    hold({ throttleUp: true }, .7);
    expect(velocity.length()).toBeGreaterThan(98);
    hold({ throttleDown: true }, .6);
    expect(velocity.length()).toBeLessThan(20);
  });

  test(`turns redirect momentum and stop promptly at ${fps} fps`, () => {
    const velocity = new Vector3(40, 0, 0);
    const rotation = new Vector3();
    for (let i = 0; i < fps * .3; i++) {
      flightVelocity(velocity, basis.forward, 40, false, dt);
      flightRotation(rotation, basis, { ...neutral, yawLeft: true }, dt);
    }
    expect(velocity.length()).toBeCloseTo(40);
    expect(Math.abs(velocity.x)).toBeLessThan(4);
    expect(rotation.y).toBeGreaterThan(1.8);
    for (let i = 0; i < fps * .1; i++) {
      flightRotation(rotation, basis, { ...neutral, yawRight: true }, dt);
    }
    expect(rotation.y).toBeLessThan(-1);
    for (let i = 0; i < fps * .2; i++) flightRotation(rotation, basis, neutral, dt);
    expect(rotation.length()).toBeLessThan(.02);
  });
}
