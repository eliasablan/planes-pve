"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useGameStore } from "@/store/useGameStore";
import { hasTerrainLineOfSight } from "@/lib/terrainHeight";
import { Glow } from "./Glow";

export type Shot = {
  id: string;
  weapon: "mg" | "missile";
  position: [number, number, number];
  direction: THREE.Vector3;
  range: number;
};

// Damage remains hitscan. Travel and exhaust are visual feedback only.
export function Projectile({ shot, onEnd }: { shot: Shot; onEnd: () => void }) {
  const group = useRef<THREE.Group>(null);
  const distance = useRef(0);
  const missile = shot.weapon === "missile";
  const color = missile ? "#58caff" : "#ffd08a";
  const orientation = useMemo(() =>
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), shot.direction), [shot]);
  const end = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!group.current?.visible || useGameStore.getState().paused) return;
    const start = group.current.position;
    const step = delta * (missile ? 620 : 880);
    distance.current += step;
    end.copy(start).addScaledVector(shot.direction, step);
    if (distance.current >= shot.range || !hasTerrainLineOfSight(start.toArray(), end.toArray())) {
      group.current.visible = false;
      onEnd();
      return;
    }
    start.copy(end);
    group.current.scale.y = Math.min(1, distance.current / (missile ? 30 : 10));
  });

  return (
    <group ref={group} position={shot.position} quaternion={orientation} scale={[1,0,1]}>
      {missile && (
        <>
          <mesh>
            <cylinderGeometry args={[.26,.31,2.4,12]} />
            <meshStandardMaterial color="#dceaff" metalness={.3} />
          </mesh>
          <mesh position={[0,1.65,0]}>
            <coneGeometry args={[.26,.9,12]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          {[0, Math.PI/2].map(angle => (
            <mesh key={angle} position={[0,-.96,0]} rotation={[0,angle,0]}>
              <boxGeometry args={[1.3,.52,.06]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          ))}
        </>
      )}
      <mesh position={[0,missile ? -6 : -4,0]}>
        <cylinderGeometry args={[missile ? .23 : .12,.015,missile ? 10 : 8,8]} />
        <meshBasicMaterial color={missile ? "#d9ffff" : "#fff3c4"} toneMapped={false} />
      </mesh>
      <mesh position={[0,missile ? -15 : -5,0]}>
        <cylinderGeometry args={[missile ? .68 : .32,0,missile ? 28 : 10,8]} />
        <meshBasicMaterial color={color} transparent opacity={.58} blending={THREE.AdditiveBlending}
          toneMapped={false} depthWrite={false} />
      </mesh>
      <Glow position={[0,-1.3,0]} diameter={missile ? 5 : 2} color={color} />
    </group>
  );
}
