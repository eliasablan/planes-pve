import { PerspectiveCamera, MathUtils } from "three";
import { applySpeedCamera, FLIGHT_MODEL } from "./flightFrame";

export const INTRO_SECONDS = 3.6;
export const APPROACH_DISTANCE = FLIGHT_MODEL.cruiseSpeed * INTRO_SECONDS;

export function countdownAt(seconds: number) {
  return MathUtils.clamp(Math.ceil(INTRO_SECONDS - seconds), 0, 3);
}

// The camera shares the aircraft's local frame. Orbit from the opposite shoulder,
// past the nose and over the wing, then lift the sight line to the horizon.
export function frameApproach(camera: PerspectiveCamera, seconds: number, reducedMotion: boolean) {
  const t = MathUtils.clamp(seconds / INTRO_SECONDS, 0, 1);
  const orbit = reducedMotion ? 1 : MathUtils.smoothstep(t, -.12, .94);
  const settle = reducedMotion ? 1 : MathUtils.smoothstep(t, .54, 1);
  const yaw = (1 - orbit) * Math.PI * 1.36;
  const height = 0.84 + 1.16 * orbit + .64 * Math.sin(Math.PI * orbit);

  // Use the gameplay lens and follow distance as the exact endpoint.
  applySpeedCamera(camera, FLIGHT_MODEL.cruiseSpeed);
  const distance = MathUtils.lerp(3.65 * Math.max(1, 1.35 / camera.aspect), camera.position.z, settle);
  camera.position.set(Math.sin(yaw) * distance, height, Math.cos(yaw) * distance);
  camera.rotation.set(-Math.atan2(height, distance) * (1 - settle), yaw, 0, "YXZ");
  camera.fov = MathUtils.lerp(43, camera.fov, settle);
  camera.updateProjectionMatrix();
}
