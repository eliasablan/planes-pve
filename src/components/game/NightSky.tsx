import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { WORLD_TOPOLOGY } from "@/lib/worldTopology";
import { useGameStore } from "@/store/useGameStore";

export const HORIZON = "#52769b";

// Sky and sea share a light direction and horizon radiance in linear RGB.
const atmosphere = `
  const vec3 moon = normalize(vec3(-0.49, 0.26, -1.0));
  const vec3 haze = vec3(0.085, 0.181, 0.328);
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
`;

const sky = atmosphere + `
  varying vec3 direction;
  void main() {
    vec3 ray = normalize(direction);
    float h = max(0., ray.y);
    float d = length(ray - moon);
    vec3 color = mix(vec3(.002,.005,.022), haze, exp(-9.*h));
    color += vec3(.11,.039,.065) * exp(-22.*h);
    vec2 p = ray.xz / (h + .16);
    vec2 cell = p * 145.;
    float star = hash(floor(cell));
    float brightness = 1.-smoothstep(.0,.32,length(fract(cell)-.5));
    color += smoothstep(.989,1.,star)*brightness*smoothstep(.15,.55,h);
    color += vec3(.35,.68,1.) * (.28*exp(-9.*d)+.65*exp(-38.*d));
    color += vec3(.82,.94,1.) * (1.-smoothstep(.034,.036,d)) * (.76+.24*noise(p*42.));
    vec2 uv = p*vec2(2.,6.);
    float cloud = noise(uv)*.52+noise(uv*2.15)*.27+noise(uv*4.4)*.14+noise(uv*9.)*.07;
    color = mix(color, vec3(.105,.16,.29)+.32*exp(-6.*d),
      smoothstep(.46,.79,cloud)*.48*smoothstep(.02,.24,h));
    gl_FragColor = vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

const sea = atmosphere + `
  varying vec3 point;
  uniform float time;
  void main() {
    vec3 ray = normalize(point-cameraPosition);
    vec2 p = point.xz * vec2(.06,.32);
    float ripple = noise(p+vec2(time*.23,time*.54))*.65 + noise(p*2.6-time*.44)*.35;
    float fresnel = pow(1.-abs(ray.y), 5.);
    vec3 color = mix(vec3(.002,.018,.044),haze,fresnel*.68) * (.55+ripple*.85);
    vec3 n = normalize(vec3(.09*(noise(p*.6)-.5),1.,(ripple-.5)*.49));
    float glint = max(0.,dot(reflect(ray,n),moon));
    color += vec3(.24,.56,.94)*(pow(glint,280.)*.38+pow(glint,1300.)*.65);
    vec2 grid = point.xz/32.;
    float radius = length(fract(grid+.5)-.5);
    float pixel = max(.01,length(fwidth(grid)));
    color += vec3(.07,.38,.65)*(1.-smoothstep(.0,pixel+.025,radius))*min(1.,.04/pixel);
    gl_FragColor = vec4(mix(color,haze+vec3(.11,.039,.065),smoothstep(1200.,4200.,distance(cameraPosition,point))),1.);
    #include <colorspace_fragment>
  }
`;

export function NightSky() {
  const water = useRef<THREE.ShaderMaterial>(null);
  useFrame((_, delta) => {
    if (water.current && !useGameStore.getState().paused) water.current.uniforms.time.value += delta;
  });
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-2}>
        <sphereGeometry args={[1, 48, 24]} />
        <shaderMaterial side={THREE.BackSide} depthWrite={false} fragmentShader={sky}
          vertexShader={`
            varying vec3 direction;
            void main() {
              direction = position;
              gl_Position = (projectionMatrix * vec4(mat3(viewMatrix)*position,1.)).xyww;
            }
          `} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WORLD_TOPOLOGY.seaLevel, 0]}>
        <planeGeometry args={[30000, 30000]} />
        <shaderMaterial ref={water} uniforms={{ time: { value: 0 } }} fragmentShader={sea}
          vertexShader={`
            varying vec3 point;
            void main() {
              point = (modelMatrix*vec4(position,1.)).xyz;
              gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
            }
          `} />
      </mesh>
    </>
  );
}
