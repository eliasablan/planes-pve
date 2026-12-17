"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, MousePointer2 } from "lucide-react";
import { drawDrone } from "./arcadeDrones";
import { ArcadeSky } from "./ArcadeSky";

type Point = { x: number; y: number };
type Shot = Point & { origin: Point; age: number; hit: boolean };

function drawPilot(ctx: CanvasRenderingContext2D, image: HTMLImageElement, pilot: Point, angle: number, size: number, time: number) {
  ctx.save();
  ctx.translate(pilot.x, pilot.y);
  ctx.rotate(angle + Math.PI / 2);
  // The wing spans 1,000 design units. Align each plume with its recessed exhaust.
  ctx.scale(size / 1000, size / 1000);
  for (const x of [-171, 171]) {
    ctx.save();
    ctx.translate(x, 268);
    ctx.scale(70, 180 + 12 * Math.sin(time * 17));
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, "#83ffffed");
    glow.addColorStop(.38, "#00dcff66");
    glow.addColorStop(1, "#008aff00");
    ctx.fillStyle = glow;
    ctx.fillRect(-1, 0, 2, 1);
    ctx.restore();
  }
  ctx.shadowColor = "#02071799";
  ctx.shadowBlur = 12;
  if (image.naturalWidth) ctx.drawImage(image, -500, -500, 1000, 800);
  ctx.restore();
}

function drawShot(ctx: CanvasRenderingContext2D, shot: Shot, reduced: boolean) {
  const { x, y, age, origin, hit } = shot;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "#28eeff";
  ctx.shadowBlur = 10;
  ctx.strokeStyle = "#bfffff";
  ctx.lineWidth = 3;
  ctx.globalAlpha = Math.max(0, 1 - age * 6);
  ctx.beginPath();
  ctx.moveTo(origin.x - x, origin.y - y);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.globalAlpha = Math.max(0, 1 - age * 2);
  ctx.shadowColor = ctx.strokeStyle = hit ? "#ff6387" : "#7affff";
  ctx.beginPath();
  ctx.arc(0, 0, 6 + age * (hit ? 98 : 35), 0, Math.PI * 2);
  ctx.stroke();
  if (hit && !reduced) {
    for (let i = 0; i < 22; i++) {
      ctx.rotate(2.4);
      ctx.fillStyle = ["#fff", "#ffa25f", "#ff357a"][i % 3];
      ctx.fillRect(age * (65 + i * 7), 0, 10 - age * 16, 2.5);
    }
  }
  ctx.restore();
}

function mountArcade(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, onHit: () => void) {
  const ship = new Image();
  ship.src = "/assets/flying-wing.svg";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: 460 }, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random(),
  }));
  const enemies = Array.from({ length: 6 }, (_, index) => ({
    x: 0, y: 0, angle: 0, size: 37 + index % 3 * 7, respawn: 0,
  }));
  const pilot = { x: 0, y: 0 };
  let aim: Point | null = null;
  let showReticle = false;
  let shots: Shot[] = [];
  let w = 0, h = 0, time = 0, frame = 0, previous = 0;
  let mobile = false;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    mobile = w <= 760;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shots = [];
    schedule();
  }

  function draw(now: number) {
    frame = 0;
    const dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    if (!motion.matches) time += dt;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e0faff";
    for (const star of stars) {
      const r = .55 + star.depth ** 4 * 1.65;
      ctx.globalAlpha = .42 + .33 * Math.sin(star.x * 400 + time * star.depth * 2);
      ctx.fillRect(star.x * w, (star.y * h + time * star.depth * 4) % h, r, r);
    }
    ctx.globalAlpha = 1;
    pilot.x = w * (mobile ? .5 : .69);
    pilot.y = h * (mobile ? .61 : .47) + Math.sin(time * 1.7) * 5;
    const size = .5 * (mobile ? Math.min(w * .47, h * .202) : Math.min(w * .304, h * .38, 540));
    const angle = aim ? Math.atan2(aim.y - pilot.y, aim.x - pilot.x) : -Math.PI / 2;
    let locked = false;
    enemies.forEach((enemy, i) => {
      if (mobile && i >= 4) return;
      enemy.respawn = Math.max(0, enemy.respawn - dt);
      if (enemy.respawn) return;
      // Stagger the patrols around the jet, leaving room for the launch menu.
      const orbit = i < 4;
      const phase = i * Math.PI / 2 + time * .24 + .62;
      const rx = w * (mobile ? .38 : .227);
      const ry = h * (mobile ? .144 : .275);
      enemy.x = orbit ? pilot.x + Math.cos(phase) * rx : w * (.245 + .17 * Math.sin(phase));
      enemy.y = orbit ? pilot.y + Math.sin(phase) * ry : h * ((i === 4 ? .176 : .813) + .019 * Math.cos(phase));
      enemy.angle = orbit ? Math.atan2(ry * Math.cos(phase), -rx * Math.sin(phase))
        : Math.atan2(-.019 * h * Math.sin(phase), w * .17 * Math.cos(phase));
      drawDrone(ctx, enemy.x, enemy.y, enemy.angle, enemy.size * (mobile ? .8 : 1));
      if (showReticle && aim && inRange(enemy, aim)) locked = true;
    });
    for (const shot of shots) shot.age += dt;
    shots = shots.filter(shot => shot.age < .5);
    for (const shot of shots) drawShot(ctx, shot, motion.matches);
    drawPilot(ctx, ship, pilot, angle, size, time);
    if (showReticle && aim) {
      ctx.save();
      ctx.translate(aim.x, aim.y);
      ctx.strokeStyle = ctx.fillStyle = locked ? "#ff6689" : "#79ffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, locked ? 23 : 12, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillRect(-1.5, -1.5, 3, 3);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(8, -1, 10, 2);
      }
      ctx.restore();
    }
    if (!motion.matches || shots.length || enemies.some(e => e.respawn > 0)) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function inRange(enemy: typeof enemies[number], point: Point) {
    return Math.hypot(enemy.x - point.x, enemy.y - point.y) < enemy.size * .67;
  }
  function track(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    aim = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    showReticle = true;
    schedule();
  }
  function fire(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    track(event);
    if (!aim) return;
    const point = aim;
    const target = enemies.find((e, i) => (!mobile || i < 4) && !e.respawn && inRange(e, point));
    if (target) {
      target.respawn = 1.4;
      onHit();
    }
    shots.push({ x: target?.x ?? point.x, y: target?.y ?? point.y, origin: { ...pilot }, age: 0, hit: !!target });
  }
  function leave() {
    showReticle = false;
    schedule();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  ship.onload = schedule;
  motion.addEventListener("change", schedule);
  canvas.addEventListener("pointermove", track);
  canvas.addEventListener("pointerdown", fire);
  canvas.addEventListener("pointerleave", leave);
  resize();
  return () => {
    observer.disconnect();
    ship.onload = null;
    motion.removeEventListener("change", schedule);
    canvas.removeEventListener("pointermove", track);
    canvas.removeEventListener("pointerdown", fire);
    canvas.removeEventListener("pointerleave", leave);
    cancelAnimationFrame(frame);
  };
}

export function HomeArcade() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hits, setHits] = useState(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) return mountArcade(canvas, ctx, () => setHits(n => n + 1));
  }, []);
  return <>
    <ArcadeSky />
    <canvas aria-hidden ref={ref} className="absolute inset-0 h-full w-full cursor-none touch-manipulation" />
    <div className="practice">
      <Crosshair size={19} /> <span>Hits</span> <strong>{String(hits).padStart(2, "0")}</strong>
      <span className="hint"><MousePointer2 size={16}/> <span>Click to shoot</span></span>
    </div>
  </>;
}
