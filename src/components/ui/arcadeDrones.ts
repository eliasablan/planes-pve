function createDronePaths() {
  return {
    silhouette: new Path2D(
      "M .5 0 .22 -.132 .045 -.152 -.304 -.356 -.469 -.373 -.397 -.222 -.5 -.164 -.456 -.074 -.425 0 -.456 .074 -.5 .164 -.397 .222 -.469 .373 -.304 .356 .045 .152 .22 .132 Z",
    ),
    wings: new Path2D(
      "M .044 -.148 -.31 -.333 -.44 -.352 -.369 -.226 -.224 -.175 Z M .044 .148 -.31 .333 -.44 .352 -.369 .226 -.224 .175 Z",
    ),
    fuselage: new Path2D(
      "M .47 0 .198 -.103 -.079 -.146 -.336 -.096 -.4 0 -.336 .096 -.079 .146 .198 .103 Z",
    ),
    spine: new Path2D(
      "M .465 0 .173 -.067 -.101 -.092 -.298 -.04 -.331 0 -.298 .04 -.101 .092 .173 .067 Z",
    ),
    canopy: new Path2D("M .22 0 .064 -.049 -.079 -.043 -.11 0 -.079 .043 .064 .049 Z"),
    canopyLight: new Path2D("M .179 0 .053 -.024 -.056 -.022 -.083 0 -.056 .022 .053 .024 Z"),
    wingLights: new Path2D(
      "M .025 -.159 -.294 -.335 -.418 -.346 M .025 .159 -.294 .335 -.418 .346 M -.33 -.236 -.22 -.193 -.153 -.186 M -.33 .236 -.22 .193 -.153 .186",
    ),
    noseLights: new Path2D("M .319 -.064 .455 0 .319 .064"),
    thrusters: new Path2D("M -.458 -.141 -.426 -.103 M -.458 .141 -.426 .103"),
    exhaustGlow: new Path2D(
      "M -.45 -.092 Q -1.05 -.099 -1.95 -.12 Q -1.05 -.141 -.45 -.148 Z M -.45 .092 Q -1.05 .099 -1.95 .12 Q -1.05 .141 -.45 .148 Z",
    ),
    exhaustCore: new Path2D("M -1.95 -.12 H -.45 M -1.95 .12 H -.45"),
  };
}

let dronePaths: ReturnType<typeof createDronePaths> | undefined;

export function drawDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
): void {
  const paths = (dronePaths ??= createDronePaths());

  // The hull is one unit long and faces right in local coordinates.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const exhaust = ctx.createLinearGradient(-1.95, 0, -.45, 0);
  exhaust.addColorStop(0, "#ff3e7300");
  exhaust.addColorStop(0.55, "#ff3e732e");
  exhaust.addColorStop(0.84, "#ff577a8c");
  exhaust.addColorStop(1, "#ff9b9c");
  const opacity = ctx.globalAlpha;
  ctx.globalAlpha = opacity * 0.42;
  ctx.fillStyle = exhaust;
  ctx.fill(paths.exhaustGlow);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = exhaust;
  ctx.lineWidth = 0.022;
  ctx.stroke(paths.exhaustCore);

  ctx.fillStyle = "#171b32";
  ctx.fill(paths.silhouette);
  ctx.strokeStyle = "#8a405e";
  ctx.lineWidth = 0.024;
  ctx.stroke(paths.silhouette);

  ctx.fillStyle = "#373048";
  ctx.fill(paths.wings);
  ctx.fillStyle = "#252b43";
  ctx.fill(paths.fuselage);
  ctx.fillStyle = "#41314c";
  ctx.fill(paths.spine);

  ctx.strokeStyle = "#ff597d";
  ctx.lineWidth = 0.026;
  ctx.stroke(paths.wingLights);
  ctx.strokeStyle = "#ff9a9f";
  ctx.lineWidth = 0.02;
  ctx.stroke(paths.noseLights);

  ctx.fillStyle = "#ff648b";
  ctx.fill(paths.canopy);
  ctx.fillStyle = "#ffc0bb";
  ctx.fill(paths.canopyLight);
  ctx.strokeStyle = "#ffe1cf";
  ctx.lineWidth = 0.027;
  ctx.stroke(paths.thrusters);
  ctx.restore();
}
