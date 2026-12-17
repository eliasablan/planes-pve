import { expect, test } from "bun:test";
import { SKY_ISLANDS, clearIslandAltitude, crossesIsland } from "./skyIslands";
import { hasTerrainLineOfSight } from "./terrainHeight";

test("the launch corridor remains open under the inverted peaks", () => {
  expect(hasTerrainLineOfSight([0,250,0], [0,250,-1200])).toBe(true);
});

test("each cliff blocks fire from either side and leaves room for spawns", () => {
  for (const { x, z, bottom, height, radius, bounds } of SKY_ISLANDS) {
    const y = bottom + height*.8;
    const a = [x-radius*1.5,y,z], b = [x+radius*1.5,y,z];
    expect(crossesIsland(a,b)).toBe(true);
    expect(crossesIsland(b,a)).toBe(true);
    const safeY = clearIslandAltitude(x,z,y,120);
    expect(safeY >= 120).toBe(true);
    expect(safeY < bottom || safeY > bounds.max.y).toBe(true);
  }
});
