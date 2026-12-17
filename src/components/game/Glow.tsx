import * as THREE from "three";

// Shared radial falloff, with depth testing so the terrain can occlude each light.
const size = 64;
const pixels = new Uint8Array(size * size * 4);
for (let i = 0; i < size * size; i++) {
  const r = Math.hypot(i % size - 31.5, Math.floor(i / size) - 31.5) / 32;
  pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 3)], i * 4);
}
const halo = new THREE.DataTexture(pixels, size, size);
halo.magFilter = THREE.LinearFilter;
halo.needsUpdate = true;

export function Glow({ color, diameter, position, opacity = 1 }: {
  color: string;
  diameter: number;
  position: [number, number, number];
  opacity?: number;
}) {
  return (
    <sprite position={position} scale={[diameter, diameter, 1]}>
      <spriteMaterial map={halo} color={color} opacity={opacity} transparent depthWrite={false}
        blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}
