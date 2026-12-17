import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import type { RefObject } from "react";
import { enemyDirections } from "@/lib/enemyDirections";
import { ROLE_STATS } from "@/lib/pveRules";
import { useGameStore } from "@/store/useGameStore";

export function EnemyDirections({ overlay }: {
  overlay: RefObject<HTMLCanvasElement | null>;
}) {
  useFrame(({ camera }) => {
    const canvas = overlay.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !(camera instanceof PerspectiveCamera)) return;
    const pixels = canvas.width;
    const factor = pixels / 400;
    ctx.setTransform(factor, 0, 0, factor, pixels / 2, pixels / 2);
    ctx.clearRect(-200, -200, 400, 400);
    const arrows = enemyDirections(camera, Object.values(useGameStore.getState().pveEnemies));
    ctx.lineJoin = "round";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    for (const { angle, distance, role, count } of arrows) {
      const color = ROLE_STATS[role].color;
      const x = Math.sin(angle), y = -Math.cos(angle);
      ctx.save();
      ctx.translate(x * 136, y * 136);
      ctx.rotate(angle);
      ctx.strokeStyle = "#030911";
      ctx.lineWidth = 3;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(12, 6);
      ctx.lineTo(0, 1);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      if (distance < ROLE_STATS[role].range) {
        ctx.beginPath();
        ctx.moveTo(-8, 12);
        ctx.lineTo(0, 8);
        ctx.lineTo(8, 12);
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      const label = count > 1 ? "×" + count : Math.round(distance) + "m";
      ctx.strokeStyle = "#030911";
      ctx.lineWidth = 3;
      ctx.strokeText(label, x * 175, y * 175 + 5);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x * 175, y * 175 + 5);
    }
  });
  return null;
}
