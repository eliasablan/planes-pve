import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { FLIGHT_MODEL } from "@/lib/flightFrame";
import { useGameStore } from "@/store/useGameStore";

// Camera-local dust moves past the pilot. Leave a clear cone around the gunsight.
export function Slipstream() {
  const mesh = useRef<THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>>(null);
  const distance = useRef(0);
  const particles = useMemo(() => Array.from({ length: 184 }, (_, i) => {
    const radius = 9 + (i * 43 % 29);
    const angle = i * 2.39996;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), depth: (i * 17.73) % 46 };
  }), []);
  const vertices = useMemo(() => new Float32Array(particles.length * 6), [particles]);
  const motion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);

  useFrame((_, delta) => {
    const lines = mesh.current;
    const { speed, paused } = useGameStore.getState();
    if (!lines || paused) return;
    const velocity = speed / 10;
    const power = THREE.MathUtils.smoothstep(velocity, 24, FLIGHT_MODEL.maxSpeed);
    lines.visible = power > 0 && !motion.matches;
    if (!lines.visible) return;
    distance.current += velocity * delta;
    lines.material.opacity = .34 * power;
    const positions = lines.geometry.getAttribute("position");
    particles.forEach(({ x, y, depth }, i) => {
      const z = (depth + distance.current) % 46 - 47;
      const length = (.35 + power * 2.2) * Math.min(1, (47 + z) / 8);
      positions.setXYZ(i * 2, x, y, z);
      positions.setXYZ(i * 2 + 1, x, y, z - length);
    });
    positions.needsUpdate = true;
  });
  return (
    <lineSegments ref={mesh} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[vertices, 3]} />
      </bufferGeometry>
      <lineBasicMaterial transparent depthWrite={false} color="#b4e7ff" blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
}
