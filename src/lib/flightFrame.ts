import { PerspectiveCamera } from "three";
import * as THREE from "three";
import type { RapierRigidBody } from "@react-three/rapier";
import type { Controls } from "@/hooks/useControls";
import { sampleTerrainHeight } from "@/lib/terrainHeight";
import { WORLD_TOPOLOGY } from "@/lib/worldTopology";

export const FLIGHT_MODEL = {
  cruiseSpeed: 36,
  maxSpeed: 104,
  minSpeed: 15,
  stopThreshold: .05,
  brakeMouseSensitivity: .32,
  // Angular velocities in radians per second.
  pitchRate: 2.2,
  yawRate: 1.9,
  rollRate: 3.8,
} as const;

export type FlightBasis = {
  rotation: THREE.Quaternion;
  forward: THREE.Vector3;
  up: THREE.Vector3;
  right: THREE.Vector3;
};

export function getFlightBasis(rotation: { x: number; y: number; z: number; w: number }): FlightBasis {
  const currentRotation = new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);

  return {
    rotation: currentRotation,
    forward: new THREE.Vector3(0, 0, -1).applyQuaternion(currentRotation),
    up: new THREE.Vector3(0, 1, 0).applyQuaternion(currentRotation),
    right: new THREE.Vector3(1, 0, 0).applyQuaternion(currentRotation),
  };
}

export function getBodySpeed(rb: RapierRigidBody) {
  const linVel = rb.linvel();
  return Math.sqrt(linVel.x ** 2 + linVel.y ** 2 + linVel.z ** 2);
}

// Exponential response keeps steering and braking consistent across frame rates.
function response(rate: number, delta: number) {
  return 1 - Math.exp(-rate * delta);
}

export function nextThrottle(speedSetting: number, controls: Controls, delta: number, currentSpeed: number) {
  // Brake from actual velocity and store the result, including partial stops.
  if (controls.brake) {
    const reduced = currentSpeed * Math.exp(-13 * delta);
    return reduced < FLIGHT_MODEL.stopThreshold ? 0 : reduced;
  }
  const input = Number(controls.throttleUp) - Number(controls.throttleDown);
  return THREE.MathUtils.clamp(speedSetting + input * 310 * delta,
    Math.min(speedSetting, FLIGHT_MODEL.minSpeed), FLIGHT_MODEL.maxSpeed);
}

export function flightVelocity(
  velocity: THREE.Vector3,
  forward: THREE.Vector3,
  speedSetting: number,
  braking: boolean,
  delta: number,
) {
  const speed = velocity.length();
  const rate = speedSetting < speed ? 9 : 7.5;
  const nextSpeed = braking ? speedSetting : THREE.MathUtils.lerp(speed, speedSetting, response(rate, delta));
  if (nextSpeed === 0) return velocity.set(0, 0, 0);

  // Redirect momentum separately from thrust so hard turns keep their speed.
  velocity.normalize().lerp(forward, response(14, delta));
  if (velocity.lengthSq() < 1e-8) velocity.copy(forward);
  return velocity.setLength(nextSpeed);
}

function mouseSensitivity(controls: Controls) {
  if (!controls.mouseControlEnabled) return 0;
  return controls.brake ? FLIGHT_MODEL.brakeMouseSensitivity : 1;
}

export function flightRotation(
  angularVelocity: THREE.Vector3,
  basis: FlightBasis,
  controls: Controls,
  delta: number,
) {
  // Scale after the response curve so precision mode preserves its shape.
  const sensitivity = mouseSensitivity(controls);
  const steer = (value: number) => value * (.4 + .6 * Math.abs(value)) * sensitivity;
  const axis = (positive: boolean, negative: boolean, mouse = 0) =>
    THREE.MathUtils.clamp(Number(positive) - Number(negative) - steer(mouse), -1, 1);
  const target = basis.right.clone()
    .multiplyScalar(axis(controls.pitchUp, controls.pitchDown, controls.mouseY) * FLIGHT_MODEL.pitchRate)
    .addScaledVector(basis.up, axis(controls.yawLeft, controls.yawRight, controls.mouseX) * FLIGHT_MODEL.yawRate)
    .addScaledVector(basis.forward, axis(controls.rollRight, controls.rollLeft) * FLIGHT_MODEL.rollRate);
  return angularVelocity.lerp(target, response(target.lengthSq() ? 16 : 24, delta));
}

export function applyFlightControls(
  rb: RapierRigidBody,
  camera: THREE.Camera,
  basis: FlightBasis,
  controls: Controls,
  speedSetting: number,
  delta: number,
) {
  const linear = new THREE.Vector3().copy(rb.linvel());
  const angular = new THREE.Vector3().copy(rb.angvel());
  rb.setLinvel(flightVelocity(linear, basis.forward, speedSetting, controls.brake, delta), true);
  rb.setAngvel(flightRotation(angular, basis, controls, delta), true);

  const sensitivity = mouseSensitivity(controls);
  const x = controls.mouseX * sensitivity;
  const y = controls.mouseY * sensitivity;
  const follow = response(8, delta);
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, x * 1.5, follow);
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, 2 - y * .65, follow);
}

export function applySpeedCamera(camera: THREE.Camera, currentSpeed: number) {
  if (!(camera instanceof PerspectiveCamera)) return;

  const speedFactor = THREE.MathUtils.clamp(currentSpeed / FLIGHT_MODEL.maxSpeed, 0, 1);
  camera.fov = THREE.MathUtils.lerp(68, 102, speedFactor);
  camera.position.z = 4.65 + speedFactor * .65;
  camera.updateProjectionMatrix();
}

// Three heights: physical y (Rapier), telemetry altitude above the sea surface (y + 5, unchanged),
// and ground clearance above the terrain or sea directly below.
export function getFlightTelemetry(
  translation: { x: number; y: number; z: number },
  currentSpeed: number,
  rotation: THREE.Quaternion
) {
  const euler = new THREE.Euler().setFromQuaternion(rotation, "YXZ");
  return {
    altitude: translation.y + 5,
    groundClearance: translation.y - Math.max(WORLD_TOPOLOGY.seaLevel, sampleTerrainHeight(translation.x, translation.z)),
    speed: currentSpeed * 10,
    pitch: (euler.x * 180) / Math.PI,
    roll: (euler.z * 180) / Math.PI,
    heading: (euler.y * 180) / Math.PI,
  };
}
