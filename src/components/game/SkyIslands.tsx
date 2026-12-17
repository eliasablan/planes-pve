import { RigidBody, TrimeshCollider } from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SKY_ISLANDS } from "@/lib/skyIslands";
import { useGameStore } from "@/store/useGameStore";
import { Glow } from "./Glow";

function mineralSeams(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = "varying vec3 rock;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>", "#include <begin_vertex>\nrock = position;",
  );
  shader.fragmentShader = "varying vec3 rock;\n" + shader.fragmentShader.replace(
    "#include <opaque_fragment>", `
      float level = rock.y + 3.*sin(rock.x*.043) + 2.*sin(rock.z*.07);
      float seam = abs(fract(level/27. + .5)-.5)*27.;
      float width = max(.4,fwidth(level));
      float veins = smoothstep(-.7,.85,sin(rock.x*.067)+cos(rock.z*.052));
      outgoingLight += vec3(.016,.48,.68)*veins*(1.-smoothstep(0.,width,seam))*min(1.,.85/width);
      #include <opaque_fragment>
    `,
  );
}

export function SkyIslands({ texture }: { texture: THREE.Texture }) {
  const shapes = useMemo(() => SKY_ISLANDS.map(({positions, indices, uvs, colors}) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
    geometry.setAttribute("uv",new THREE.BufferAttribute(uvs,2));
    geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.computeVertexNormals();
    return geometry;
  }), []);
  return (
    <group>
      <SummitPines />
      <RigidBody type="fixed" colliders={false} name="ground">
      {SKY_ISLANDS.map(({positions,indices,tipX,z,bottom,radius},i) => (
        <group key={i}>
          <TrimeshCollider args={[positions,indices]} />
          <mesh geometry={shapes[i]}>
            <meshStandardMaterial map={texture} bumpMap={texture} bumpScale={1.4} vertexColors
              emissive="#0b1626" roughness={.84} flatShading onBeforeCompile={mineralSeams} />
          </mesh>
          {radius > 80 && <Cascade x={tipX} y={bottom} z={z} radius={radius} />}
          <Glow position={[tipX,bottom,z]} diameter={Math.min(60,radius*.7)} color="#23bfff" />
        </group>
      ))}
      </RigidBody>
    </group>
  );
}

// Falling luminous mist below the largest tips fades before reaching the ground.
function Cascade({ x, y, z, radius }: { x: number; y: number; z: number; radius: number }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const length = Math.min(205, radius * .9, y * .53);
  useFrame((_, delta) => {
    if (material.current && !useGameStore.getState().paused) material.current.uniforms.time.value += delta;
  });
  return (
    <mesh position={[x, y - length*.41, z]}>
      <cylinderGeometry args={[length*.025, length*.095, length, 18, 1, true]} />
      <shaderMaterial ref={material} uniforms={{ time: { value: 0 } }}
        transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 vUv;
          void main(){
            vUv = uv;
            gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`}
        fragmentShader={`
          uniform float time;
          varying vec2 vUv;
          void main(){
            float a = vUv.x*6.283185;
            float flow = vUv.y*23.+time*4.;
            float threads = pow(.5+.5*sin(a*13.+.3*sin(flow)),4.);
            float pulse = .65+.35*sin(flow+sin(a*9.)*5.);
            float opacity = (.065+threads*.45)*pulse*smoothstep(0.,.86,vUv.y);
            gl_FragColor = vec4(.055,.64,1.,opacity);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
}

function SummitPines() {
  const trees = useRef<THREE.InstancedMesh>(null);
  const crowns = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const tree = new THREE.Object3D();
    for (const { positions, radius, height, bottom } of SKY_ISLANDS) {
      if (radius < 40) continue;
      for (let i = 0; i < positions.length; i += 3) {
        const y = positions[i+1];
        if (y < bottom + height*.91 || y >= bottom + height || i % 5 === 0) continue;
        const size = 5 + (i*37 % 13);
        tree.position.set(positions[i], y + size*.36, positions[i+2]);
        tree.scale.set(size*.22, size, size*.22);
        tree.updateMatrix();
        matrices.push(tree.matrix.clone());
      }
    }
    return matrices;
  }, []);
  useLayoutEffect(() => {
    const mesh = trees.current;
    if (!mesh) return;
    crowns.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [crowns]);
  return (
    <instancedMesh ref={trees} args={[undefined,undefined,crowns.length]}>
      <coneGeometry args={[1,1,6]} />
      <meshStandardMaterial color="#17444a" flatShading />
    </instancedMesh>
  );
}
