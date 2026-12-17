import styles from "./ArcadeSky.module.css";

// Stable scenery across server rendering, hydration and resizes.
function terrain(layer: number) {
  const edge = Array.from({ length: 81 }, (_, i) => {
    const x = i * 18;
    const h = 44 + 75 * Math.cos(i * .076 + layer) + 32 * Math.sin(i * .4 + layer * 4)
      + 14 * Math.sin(i * 1.7) + 7 * Math.cos(i * 2.3);
    return [x, Math.round(240 - (h + 96) * (.44 + .56 * Math.abs(i - 40) / 40) + layer * 28)];
  });
  const lines = edge.map(([x,y]) => {
    const dx = (x - 810) * .19;
    return `M${x},${y}l${dx},${300-y}`;
  });
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    lines.push("M" + edge.map(([x,y]) => [(x + (x-810)*.19*t).toFixed(1), (y + (300-y)*t).toFixed(1)]).join("L"));
  }
  return <g key={layer}>
    <polygon points={`0,310 ${edge.join(" ")} 1440,310`} fill={layer ? "#060d24" : "#1c1646"} />
    <path d={lines.join("")} stroke={layer ? "#2186e6" : "#af6bff"} opacity=".42" strokeWidth=".8" />
    <polyline points={edge.join(" ")} stroke={layer ? "#43bfff" : "#db95ff"} />
  </g>;
}

export function ArcadeSky() {
  return <div aria-hidden className={styles.sky}>
    <div className={styles.sun} />
    <svg viewBox="0 0 1440 300" preserveAspectRatio="none" fill="none" className={styles.range}>
      {terrain(0)}{terrain(1)}
    </svg>
    <div className={styles.floor} />
  </div>;
}
