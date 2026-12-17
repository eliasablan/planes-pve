"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FLIGHT_MODEL } from "@/lib/flightFrame";
import { useGameStore } from "@/store/useGameStore";
import { Glow } from "./Glow";

type Point = [number, number, number];

// Spanwise sections of a cranked flying wing. Each row gives the leading
// edge, upper ridge, trailing edge and keel, from centreline to wingtip.
const sections: Point[][] = [
  [[0,0,-1.56],[0,.32,-.35],[0,.12,.38],[0,-.17,-.23]],
  [[.23,0,-.99],[.23,.15,-.21],[.23,.02,.69],[.23,-.12,-.1]],
  [[.56,0,-.54],[.56,.11,.08],[.56,-.01,.76],[.56,-.08,.12]],
  [[1.24,.02,.29],[1.24,.07,.45],[1.24,0,.68],[1.24,-.03,.47]],
  [[1.45,.04,.55],[1.45,.055,.59],[1.45,.02,.63],[1.45,.01,.59]],
];

function wing() {
  const positions: number[] = [];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i-1], b = sections[i];
    for (let j = 0; j < 4; j++) {
      const k = (j+1) % 4;
      positions.push(...a[j], ...a[k], ...b[j], ...b[j], ...a[k], ...b[k]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function strip(start: Point, end: Point, width: number) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const mid = from.clone().lerp(to, .5);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), to.sub(from).normalize());
  return new THREE.BoxGeometry(width, width, from.distanceTo(mid)*2 + width*.5)
    .applyQuaternion(rotation).translate(mid.x, mid.y, mid.z).toNonIndexed();
}

const shell = wing();
const neon = mergeGeometries([
  strip([1.23,.045,.29], [1.45,.056,.55], .033),
  strip([1.45,.056,.55], [1.45,.025,.63], .033),
  strip([1.45,.025,.63], [1.19,.012,.69], .033),
  strip([.045,.029,-1.45], [.23,.159,-.21], .014),
  strip([.23,.159,-.21], [.23,.03,.69], .014),
  strip([.23,.03,.69], [.47,.01,.74], .018),
]);
const nozzle = new THREE.CylinderGeometry(.197,.145,1.27,6,1,false,Math.PI/6)
  .rotateX(Math.PI/2).translate(0,0,-.075);
const rim = new THREE.RingGeometry(.133,.174,6);
const exhaust = new THREE.ConeGeometry(.136,1,6,1,true).rotateX(Math.PI/2).translate(0,0,.5);

function EngineWake({ color }: { color: string }) {
  const wake = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!wake.current) return;
    const power = useGameStore.getState().speed / (10 * FLIGHT_MODEL.maxSpeed);
    wake.current.scale.z = .04 + 1.44 * power ** 2;
  });
  return (
    <group ref={wake}>
      <mesh geometry={exhaust}>
        <meshBasicMaterial color={color} transparent opacity={.32} blending={THREE.AdditiveBlending}
          depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <Glow position={[0,0,.18]} diameter={.69} color={color} opacity={.68} />
    </group>
  );
}

export function AirplaneModel({ hp, variant = "player", playerColor = "#46eaff" }: {
  hp: number;
  variant?: "player" | "enemy";
  playerColor?: string;
}) {
  const pilot = variant === "player";
  const light = hp < 35 ? "#ff974d" : pilot ? playerColor : "#ff493d";
  return (
    <group>
      {[-1,1].map(side => (
        <group key={side} scale={[side,1,1]}>
          <mesh geometry={shell} castShadow>
            <meshStandardMaterial color="#263344" metalness={.53} roughness={.36} flatShading />
          </mesh>
          <mesh geometry={neon}>
            <meshBasicMaterial color={light} toneMapped={false} />
          </mesh>
          <Glow position={[1.42,.07,.59]} diameter={pilot ? .46 : 2.4} color={light} />
          <group position={[.64,.01,.38]} scale={[1,.83,1]}>
            <mesh geometry={nozzle} castShadow>
              <meshStandardMaterial color="#101724" metalness={.42} roughness={.32} flatShading />
            </mesh>
            <mesh geometry={rim} position={[0,0,.564]}>
              <meshBasicMaterial color={light} toneMapped={false} />
            </mesh>
            {pilot ? <group position={[0,0,.57]}><EngineWake color={light} /></group>
              : <Glow position={[0,0,.61]} diameter={3.5} color={light} />}
          </group>
        </group>
      ))}
      <mesh position={[0,.207,-.39]} scale={[.116,.13,.38]}>
        <sphereGeometry args={[1,12,8]} />
        <meshStandardMaterial color="#050c16" roughness={.12} metalness={.46} />
      </mesh>
    </group>
  );
}
