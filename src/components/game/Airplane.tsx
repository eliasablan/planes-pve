"use client";

import { useFrame } from "@react-three/fiber";
import { CollisionEnterPayload, CuboidCollider, RigidBody, RapierRigidBody } from "@react-three/rapier";
import { useRef, useState } from "react";
import * as THREE from "three";
import { APPROACH_DISTANCE, countdownAt, frameApproach, INTRO_SECONDS } from "@/lib/flightIntro";
import { useControls } from "@/hooks/useControls";
import { PerspectiveCamera, Trail } from "@react-three/drei";
import { useGameStore } from "@/store/useGameStore";
import { playGameSound } from "@/lib/gameAudio";
import { createPveFiring, WEAPONS } from "@/lib/pveCombat";
import { Projectile, type Shot } from "./Projectiles";
import { Slipstream } from "./Slipstream";
import { AirplaneModel } from "./AirplaneModel";
import { Explosion } from "./PveDirector";
import { WORLD_TOPOLOGY } from "@/lib/worldTopology";
import {
  DAMAGE,
  applyLocalDamage,
  eliminateLocalPlayer,
} from "@/lib/combatResolution";
import {
  applyFlightControls,
  FLIGHT_MODEL,
  applySpeedCamera,
  getBodySpeed,
  getFlightBasis,
  getFlightTelemetry,
  nextThrottle,
} from "@/lib/flightFrame";

export function Airplane({ explosionTime, onCountdown, onReady }: {
  explosionTime: number | null;
  onCountdown: (value: number) => void;
  onReady: () => void;
}) {
  const rb = useRef<RapierRigidBody>(null);
  const playing = useGameStore(state => state.gameStatus === "playing");
  const controls = useControls(playing);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const approach = useRef({ elapsed: 0, digit: 0 });
  const hp = useGameStore((state) => state.hp);
  const [firing] = useState(() => createPveFiring({ getState: useGameStore.getState, playSound: playGameSound }));
  
  const [shots, setShots] = useState<Shot[]>([]);
  
  const currentThrottle = useRef<number>(FLIGHT_MODEL.cruiseSpeed);
  const spawnTime = useRef(0);
  const invulnerabilityDuration = 3000;
  const lastDamage = useRef(0);

  const { damageRadius } = WORLD_TOPOLOGY.combatBoundary;

  useFrame((state, delta) => {
    const game = useGameStore.getState();
    if (!rb.current || game.hp <= 0 || game.paused) return;

    if (game.gameStatus === "idle") {
      const camera = state.camera;
      if (!(camera instanceof THREE.PerspectiveCamera) || !camera.parent) return;
      const shot = approach.current;
      // Don't count asset loading or tab suspension against the pilot.
      if (shot.digit && !document.hidden) shot.elapsed += Math.min(delta, .1);
      rb.current.setLinvel({ x: 0, y: 0, z: -FLIGHT_MODEL.cruiseSpeed }, true);
      frameApproach(camera, shot.elapsed, reducedMotion);
      const digit = countdownAt(shot.elapsed);
      if (shot.elapsed >= INTRO_SECONDS) {
        spawnTime.current = Date.now();
        onReady();
      } else if (digit !== shot.digit) {
        shot.digit = digit;
        onCountdown(digit);
      }
      return;
    }

    if (controls.selectMG) game.setSelectedWeapon('mg');
    if (controls.selectMissile) game.setSelectedWeapon('missile');

    const rotation = rb.current.rotation();
    const translation = rb.current.translation();
    const basis = getFlightBasis(rotation);
    
    if (translation.y < WORLD_TOPOLOGY.seaLevel + 0.5) {
      eliminateLocalPlayer();
      return;
    }

    currentThrottle.current = nextThrottle(currentThrottle.current, controls, delta, getBodySpeed(rb.current));
    applyFlightControls(rb.current, state.camera, basis, controls, currentThrottle.current, delta);
    const currentSpeed = getBodySpeed(rb.current);
    applySpeedCamera(state.camera, currentSpeed);

    // 6. TELEMETRY
    game.publishFlight({
      localPlayerPosition: [translation.x, translation.z],
      ...getFlightTelemetry(translation, currentSpeed, basis.rotation),
    });

    // 7. TARGET LOCK
    const now = Date.now();
    const { lock, fired } = firing.update({
      now,
      firing: controls.fire,
      origin: [translation.x, translation.y, translation.z],
      forward: [basis.forward.x, basis.forward.y, basis.forward.z],
    });
    game.setTargetLock(lock);

    if (fired) {
      const origin: Shot["position"] = [translation.x, translation.y, translation.z];
      const target = lock?.inSolution ? game.pveEnemies[lock.id] : undefined;
      const direction = target
        ? new THREE.Vector3(...target.position).sub(new THREE.Vector3(...origin)).normalize()
        : basis.forward;
      const shot: Shot = {
        id: crypto.randomUUID(), position: origin, weapon: fired, direction,
        range: target && lock ? lock.distance : WEAPONS[fired].range,
      };
      setShots(prev => [...prev, shot]);
    }

    const distToCenter = Math.sqrt(translation.x * translation.x + translation.z * translation.z);
    if (distToCenter > damageRadius && now - lastDamage.current > 1000) {
      lastDamage.current = now;
      applyLocalDamage(DAMAGE.boundary);
    }
  });

  const handleCollision = (e: CollisionEnterPayload) => {
    if (!playing || Date.now() - spawnTime.current < invulnerabilityDuration) return;
    if (e.other.rigidBodyObject?.name === "ground") {
      eliminateLocalPlayer();
    }
  };

  return (
    <>
      <RigidBody ref={rb} colliders={false} position={[0, 250, APPROACH_DISTANCE]} onCollisionEnter={handleCollision}>
        {/* Preserve the loaded aircraft's measured flight response independently of cosmetic meshes. */}
        <CuboidCollider args={[1.32, .25, 1.2]} massProperties={{
          mass: 7.3572,
          centerOfMass: { x: 0, y: -.00453, z: -.53714 },
          principalAngularInertia: { x: 3.98356, y: 5.4923, z: 2.42615 },
          angularInertiaLocalFrame: { x: .707125, y: .002598, z: -.707079, w: -.002599 },
        }} />
        <PerspectiveCamera makeDefault position={[0, 1.5, 5]} fov={75} near={1} far={5000}>
          {playing && <Slipstream />}
        </PerspectiveCamera>
        {explosionTime !== null ? (
          <group scale={0.24}>
            <Explosion explosion={{ id: "player", position: [0, 0, 0], color: "#ffb347", timestamp: explosionTime }} />
          </group>
        ) : (
          <group>
            {hp < 75 && (
              <Trail width={1.5} length={8} color={hp < 40 ? "#111" : "#fff"} attenuation={(t) => t * t}>
                <mesh position={[0, 0, 1.2]} />
              </Trail>
            )}
            <AirplaneModel hp={hp} />
          </group>
        )}
      </RigidBody>
      {playing && shots.map(shot => (
        <Projectile key={shot.id} shot={shot} onEnd={() => setShots(prev => prev.filter(s => s.id !== shot.id))} />
      ))}
    </>
  );
}
