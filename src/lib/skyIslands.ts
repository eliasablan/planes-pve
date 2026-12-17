import { Box3, Ray, Vector3 } from "three";

// [x, lowest tip, z, radius, height]. The central launch lane stays clear.
const formations = [
  [755, 306, -880, 428, 405], [-415, 335, -395, 142, 186],
  [-275, 258, -360, 42, 76], [-105, 358, -570, 40, 56],
  [175, 208, -440, 60, 110], [102, 244, -395, 14, 29],
  [-185, 465, 265, 612, 250], [265, 318, 410, 112, 165],
  [-720, 175, 550, 93, 150], [-690, 263, 390, 40, 52],
  [-1040, 250, -265, 232, 364], [852, 270, 308, 245, 358],
  [540, 306, 87, 67, 117], [108, 215, 845, 85, 140],
  [-230, 238, 975, 110, 150], [-330, 340, 800, 44, 56],
  [365, 285, 1160, 191, 212], [-1090, 225, -1250, 234, 264],
] as const;

function buildIsland([x, bottom, z, radius, height]: typeof formations[number], seed: number) {
  const count = radius > 150 ? 72 : 32;
  // Radius and elevation along a broken basalt cliff, from stalactite to plateau.
  const profile = [[0,0],[.12,.24],[.24,.4],[.42,.51],[.64,.63],[.79,.72],
    [.95,.76],[1,.87],[.98,.93],[.8,.955],[.56,.98],[.28,.97],[0,1]];
  const lean = Math.sin(seed * 19) * .32;
  const shelves = seed % 3 === 1;
  const positions: number[] = [], indices: number[] = [], uvs: number[] = [];
  const colors: number[] = [];
  profile.forEach(([r, h], ring) => {
    for (let i = 0; i <= count; i++) {
      const a = i % count / count * Math.PI * 2;
      const ridge = Math.sin(a*5+seed)*.1 + Math.cos(a*9-seed)*.065 + Math.sin(a*15)*.055;
      const rough = Math.sin(a*13+ring*3+seed)*.035;
      const width = radius*(shelves ? Math.pow(r,.64) : r)*(1+ridge+rough);
      const dip = Math.max(0, Math.sin(a*(4+seed%5)+seed*3)) ** 6;
      const y = h + Math.min(r*3,1)*(rough*.55 + ridge*.13 - (h < .86 ? Math.min(h*.7,.3)*dip : 0));
      positions.push(x + lean*radius*(1-h) + width*Math.cos(a), bottom + height*y, z + width*.8*Math.sin(a));
      uvs.push(i/count * Math.ceil(radius/18), (h + r*.5) * height/68);
      const brightness = .56 + ridge + rough;
      colors.push(...(h >= .93 ? [.048,.21,.18] : [.19*brightness,.27*brightness,.42*brightness]));
      if (ring && i < count) {
        const k = ring*(count+1)+i, prev = k-count-1;
        indices.push(prev,k,prev+1,prev+1,k,k+1);
      }
    }
  });
  const vertices = new Float32Array(positions);
  return {
    positions: vertices, indices: new Uint32Array(indices), colors: new Float32Array(colors),
    uvs: new Float32Array(uvs), bounds: new Box3().setFromArray(vertices),
    x, z, bottom, radius, height, tipX: x + lean*radius,
  };
}

export const SKY_ISLANDS = formations.map(buildIsland);
const lowestTip = Math.min(...SKY_ISLANDS.map(island => island.bounds.min.y));

// The broad phase also avoids triangle work for shots below the islands.
export function crossesIsland(from: readonly number[], to: readonly number[]) {
  if (Math.max(from[1], to[1]) < lowestTip) return false;
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const lengthSq = start.distanceToSquared(end);
  const ray = new Ray(start, end.sub(start).normalize());
  const hit = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const { bounds, indices, positions } of SKY_ISLANDS) {
    if (!bounds.containsPoint(start) &&
      (!ray.intersectBox(bounds, hit) || start.distanceToSquared(hit) > lengthSq)) continue;
    for (let i = 0; i < indices.length; i += 3) {
      a.fromArray(positions, indices[i]*3);
      b.fromArray(positions, indices[i+1]*3);
      c.fromArray(positions, indices[i+2]*3);
      if (ray.intersectTriangle(a,b,c,false,hit) && start.distanceToSquared(hit) <= lengthSq) return true;
    }
  }
  return false;
}

// Merge overlapping bands before picking the nearest safe altitude. Otherwise
// diverting around a second peak could put an aircraft inside the first one.
const byAltitude = [...SKY_ISLANDS].sort((a,b) => a.bottom - b.bottom);

export function clearIslandAltitude(x: number, z: number, y: number, floor: number) {
  const altitude = Math.max(floor, y);
  let lower = Infinity, upper = -Infinity;
  for (const { bounds, bottom, radius, x: cx, z: cz } of byAltitude) {
    const below = bottom - 25;
    if (below > Math.max(upper, altitude)) break;
    if (Math.hypot(x-cx, (z-cz)/.8) > radius*1.3 + 25) continue;
    if (below > upper) lower = below;
    upper = Math.max(upper, bounds.max.y + 25);
  }
  if (altitude <= lower || altitude >= upper) return altitude;
  return lower >= floor && altitude - lower < upper - altitude ? lower : upper;
}
