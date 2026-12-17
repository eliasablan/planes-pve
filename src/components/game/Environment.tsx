"use client";

import { SkyIslands } from "./SkyIslands";
import { NightSky, HORIZON } from "./NightSky";
import { RigidBody, TrimeshCollider } from "@react-three/rapier";
import { useLoader } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { WORLD_TOPOLOGY } from "@/lib/worldTopology";
import { buildTerrainMesh } from "@/lib/terrainHeight";
import { generateScatter, type ScatterItem } from "@/lib/terrainScatter";

export function Environment() {
  const map = useLoader(THREE.TextureLoader, "/assets/game/textures/terrain/rocky-terrain.webp");
  const cliff = useMemo(() => {
    const texture = map.clone();
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }, [map]);
  useLayoutEffect(() => () => cliff.dispose(), [cliff]);
  const scatter = useMemo(() => generateScatter(), []);
  const terrain = useMemo(() => buildTerrainMesh(), []);

  return (
    <>
      <color attach="background" args={[HORIZON]} />
      <NightSky />
      <hemisphereLight args={["#bddcff", "#506294", 1.25]} />
      <directionalLight color="#9abaff" position={[400, 350, 700]} intensity={0.75} />
      <directionalLight
        position={[-800, 880, -1630]}
        color="#b4eaff"
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={0.0001}
        shadow-normalBias={0.05}
        shadow-camera-left={-1200}
        shadow-camera-right={1200}
        shadow-camera-top={1200}
        shadow-camera-bottom={-1200}
        shadow-camera-near={500}
        shadow-camera-far={3300}
      />

      {/* The collider reuses the rendered surface's buffers, so lethal ground matches what the pilot sees. */}
      <RigidBody type="fixed" colliders={false} name="ground">
        <TrimeshCollider args={[terrain.positions, terrain.indices]} />
        <TerrainSurface positions={terrain.positions} indices={terrain.indices} />
      </RigidBody>

      <SkyIslands texture={cliff} />
      <NatureScatter items={scatter} />
      <fog attach="fog" args={[HORIZON, 420, 3000]} />
    </>
  );
}

function TerrainSurface({ positions, indices }: { positions: Float32Array; indices: Uint32Array }) {
  const texture = useLoader(THREE.TextureLoader, "/assets/game/textures/terrain/rocky-terrain.webp");
  const detailTexture = useMemo(() => {
    const map = texture.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(28, 28);
    map.anisotropy = 4;
    return map;
  }, [texture]);
  useLayoutEffect(() => () => detailTexture.dispose(), [detailTexture]);
  const geometry = useMemo(() => createTerrainGeometry(positions, indices), [indices, positions]);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial map={detailTexture} bumpMap={detailTexture} bumpScale={0.55}
        vertexColors roughness={0.93} onBeforeCompile={addContours} />
    </mesh>
  );
}

// Draw survey marks directly on the lit heightfield to avoid a second mesh and z-fighting.
function addContours(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = "varying vec3 terrain;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>", "#include <begin_vertex>\nterrain = position;",
  );
  shader.fragmentShader = "varying vec3 terrain;\n" + shader.fragmentShader.replace(
    "#include <opaque_fragment>", `
      float height = terrain.y - (${WORLD_TOPOLOGY.seaLevel.toFixed(1)});
      float width = max(.16, fwidth(height));
      float line = abs(fract(height / 16. + .5) - .5)*16.;
      float contour = (1.-smoothstep(0.,width,line))*min(1.,.55/width);
      vec2 grid = terrain.xz/21.;
      float pixel = max(.01,length(fwidth(grid)));
      float dotMask = 1.-smoothstep(0.,pixel+.033,length(fract(grid+.5)-.5));
      outgoingLight += vec3(.035,.32,.50) * (contour*.48 + dotMask*min(1.,.07/pixel));
      outgoingLight += vec3(.02,.53,.85)*exp(-abs(height)*.95);
      #include <opaque_fragment>
    `,
  );
}

const TREE_TINTS = ["#144752", "#185259", "#154052", "#215968"];
const PINE_TINTS = ["#112939", "#163548", "#102533", "#173b42"];
const ROCK_TINTS = ["#6b706a", "#7d7a70", "#5c625d", "#8a877c"];

// One instanced mesh per part keeps vegetation at a handful of draw calls; geometries are unit-sized
// with their base at y = 0 and scaled by each item's size.
function NatureScatter({ items }: { items: ScatterItem[] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const pineRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);

  const groups = useMemo(() => {
    const byKind = (kind: ScatterItem["kind"]) => items.filter((item) => item.kind === kind);
    const trees = byKind("tree");
    const pines = byKind("pine");
    return { trees, pines, trunks: [...trees, ...pines], rocks: byKind("rock"), bushes: byKind("bush") };
  }, [items]);

  const geometries = useMemo(
    () => ({
      trunk: new THREE.CylinderGeometry(0.055, 0.08, 0.42, 6).translate(0, 0.21, 0),
      canopy: new THREE.DodecahedronGeometry(0.33, 1).translate(0, 0.66, 0),
      pine: new THREE.ConeGeometry(0.25, 0.86, 7).translate(0, 0.57, 0),
      bush: new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.42, 0),
      rock: new THREE.DodecahedronGeometry(0.5, 0).translate(0, 0.32, 0),
    }),
    [],
  );

  useLayoutEffect(() => {
    const widen = (item: ScatterItem) => 0.9 + (item.rotation % 1) * 0.25;
    placeInstances(trunkRef.current, groups.trunks, (item) => [item.size, item.size, item.size]);
    placeInstances(canopyRef.current, groups.trees, (item) => [item.size * widen(item), item.size, item.size * widen(item)], TREE_TINTS);
    placeInstances(pineRef.current, groups.pines, (item) => [item.size, item.size, item.size], PINE_TINTS);
    placeInstances(bushRef.current, groups.bushes, (item) => [item.size * 1.2, item.size * 0.8, item.size * 1.1], TREE_TINTS);
    placeInstances(rockRef.current, groups.rocks, (item) => [item.size, item.size * 0.62, item.size * 0.82], ROCK_TINTS, 0.18);
  }, [groups]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[geometries.trunk, undefined, groups.trunks.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#6f4e37" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[geometries.canopy, undefined, groups.trees.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={pineRef} args={[geometries.pine, undefined, groups.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={rockRef} args={[geometries.rock, undefined, groups.rocks.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading />
      </instancedMesh>
      <instancedMesh ref={bushRef} args={[geometries.bush, undefined, groups.bushes.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#d8f0d0" roughness={0.92} flatShading />
      </instancedMesh>
    </group>
  );
}

function placeInstances(
  mesh: THREE.InstancedMesh | null,
  list: ScatterItem[],
  shape: (item: ScatterItem) => [number, number, number],
  tints?: string[],
  tilt = 0,
) {
  if (!mesh) return;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  list.forEach((item, index) => {
    dummy.position.set(...item.position);
    dummy.rotation.set(tilt * Math.sin(item.rotation * 3), item.rotation, tilt * Math.cos(item.rotation * 5));
    dummy.scale.set(...shape(item));
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (tints) mesh.setColorAt(index, color.set(tints[index % tints.length]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

// Colour by height and slope: wet sand, beach, meadow, forest floor, bare rock on steep or high
// ground and pale caps on the crests. A neutral detail texture breaks up the large faces.
function createTerrainGeometry(positions: Float32Array, indices: Uint32Array) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();

  const count = positions.length / 3;
  const extent = positions[(count - 1) * 3] - positions[0];
  const uvs = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const normals = geometry.getAttribute("normal");
  const palette = {
    wetSand: new THREE.Color("#437c99"),
    sand: new THREE.Color("#7897b3"),
    meadow: new THREE.Color("#326477"),
    grass: new THREE.Color("#285166"),
    forest: new THREE.Color("#213850"),
    rock: new THREE.Color("#4a5876"),
    highRock: new THREE.Color("#778ca9"),
    cap: new THREE.Color("#bbd9f4"),
  };
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const x = positions[i * 3];
    const h = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    uvs[i * 2] = (x - positions[0]) / extent;
    uvs[i * 2 + 1] = (z - positions[2]) / extent;

    const ny = normals.getY(i);
    const slope = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(ny, 0.05);
    const jitter = (seededNoise(i, 61) - 0.5) * 6;
    const level = h + jitter;

    if (level < -2) color.copy(palette.wetSand);
    else if (level < 3) color.copy(palette.sand);
    else if (level < 8) color.copy(palette.sand).lerp(palette.meadow, (level - 3) / 5);
    else if (level < 40) color.copy(palette.meadow).lerp(palette.grass, (level - 8) / 32);
    else if (level < 110) color.copy(palette.grass).lerp(palette.forest, Math.min(1, (level - 40) / 50));
    else color.copy(palette.forest).lerp(palette.rock, Math.min(1, (level - 110) / 35));

    const rockiness = THREE.MathUtils.smoothstep(slope, 0.55, 0.95);
    if (h > 3) color.lerp(level > 120 ? palette.highRock : palette.rock, rockiness);
    if (level > 160) color.lerp(palette.cap, THREE.MathUtils.smoothstep(level, 160, 185) * (1 - rockiness * 0.5));

    colors.set([color.r, color.g, color.b], i * 3);
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function seededNoise(index: number, salt: number) {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
