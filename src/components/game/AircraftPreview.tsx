"use client";

import { Canvas } from "@react-three/fiber";
import { AirplaneModel } from "./AirplaneModel";

export default function AircraftPreview() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [1.28, 1.25, -5], fov: 16, near: 0.1, far: 20 }}
    >
      <hemisphereLight args={["#dbeaff", "#284361", 2.3]} />
      <directionalLight position={[4, 5, -2]} color="#e1efff" intensity={3} />
      <directionalLight position={[-3, 2, 4]} color="#80bcff" intensity={1.2} />
      <directionalLight position={[-3, 5, -4]} color="#c6deff" intensity={2} />
      <group rotation={[0, 0, -0.045]}>
        <AirplaneModel hp={100} />
      </group>
    </Canvas>
  );
}
