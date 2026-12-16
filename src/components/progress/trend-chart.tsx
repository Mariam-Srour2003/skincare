import { formatDateKeyShort } from "@/lib/dates";

type Point = { date: string; skin: number | null; stress: number | null; completion: number | null };

/**
 * Bars = routine completion (0-100%), lines = skin rating and stress (1-5).
 * Plain SVG so it renders on the server, works offline and in dark mode.
 */
export function TrendChart({ points }: { points: Point[] }) {
  const W = 640;
  const H = 220;
  const pad = { l: 28, r: 8, t: 10, b: 24 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const n = Math.max(points.length, 1);
  const x = (i: number) => pad.l + (iw * (i + 0.5)) / n;
  const y5 = (v: number) => pad.t + ih - ((v - 1) / 4) * ih;
  const barW = Math.max(2, (iw / n) * 0.6);

  const line = (key: "skin" | "stress") => {
    let d = "";
    let open = false;
    points.forEach((p, i) => {
      const v = p[key];
      if (v === null) {
        open = false;
        return;
      }
      d += `${open ? "L" : "M"}${x(i).toFixed(1)},${y5(v).toFixed(1)} `;
      open = true;
    });
    return d;
  };

  const ticks = points.length > 1 ? [0, Math.floor((points.length - 1) / 2), points.length - 1] : [0];

  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Skin rating, stress and routine completion over time">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y5(v)} y2={y5(v)} className="stroke-slate-200 dark:stroke-slate-700" strokeDasharray="3 4" />
            <text x={pad.l - 8} y={y5(v) + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
              {v}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          p.completion !== null ? (
            <rect
              key={p.date}
              x={x(i) - barW / 2}
              y={pad.t + ih - (p.completion / 100) * ih}
              width={barW}
              height={(p.completion / 100) * ih}
              rx={1.5}
              className="fill-sky-200 dark:fill-sky-900"
            >
              <title>{`${p.date}: ${p.completion}% done`}</title>
            </rect>
          ) : null,
        )}
        <path d={line("stress")} className="fill-none stroke-amber-500" strokeWidth={2} strokeLinejoin="round" />
        <path d={line("skin")} className="fill-none stroke-pink-500" strokeWidth={2.5} strokeLinejoin="round" />
        {points.map((p, i) =>
          p.skin !== null ? (
            <circle key={`s-${p.date}`} cx={x(i)} cy={y5(p.skin)} r={3} className="fill-pink-500">
              <title>{`${p.date}: skin ${p.skin}/5`}</title>
            </circle>
          ) : null,
        )}
        {ticks.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[10px]">
            {points[i] ? formatDateKeyShort(points[i].date) : ""}
          </text>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-pink-500" /> Skin (1–5)</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-amber-500" /> Stress (1–5)</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-sky-200" /> Routine done %</span>
      </figcaption>
    </figure>
  );
}
