"use client";

import { useState } from "react";
import { formatKey } from "@/lib/dates";

const W = 720;

/** Daily completion bars (0–100%). One series, so no legend. */
export function CompletionBars({ days }: { days: Array<{ date: string; pct: number | null; done: number; total: number }> }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 180;
  const padL = 36;
  const padB = 24;
  const innerW = W - padL - 4;
  const innerH = H - padB - 8;
  const slot = innerW / days.length;
  const barW = Math.max(2, slot - 2); // 2px gap between bars
  const labelEvery = days.length > 45 ? 14 : 7;
  const h = hover !== null ? days[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Share of planned steps done each day">
        {[0, 50, 100].map((t) => {
          const y = 8 + innerH - (t / 100) * innerH;
          return (
            <g key={t}>
              <line x1={padL} x2={W} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
                {t}%
              </text>
            </g>
          );
        })}
        {days.map((d, i) => {
          const x = padL + i * slot + 1;
          const v = d.pct ?? 0;
          const bh = Math.max(d.pct === null ? 0 : 2, v * innerH);
          const y = 8 + innerH - bh;
          return (
            <g key={d.date}>
              {d.pct !== null ? (
                <path
                  d={`M${x},${8 + innerH} V${y + Math.min(4, bh)} Q${x},${y} ${x + Math.min(4, barW / 2)},${y} H${x + barW - Math.min(4, barW / 2)} Q${x + barW},${y} ${x + barW},${y + Math.min(4, bh)} V${8 + innerH} Z`}
                  fill="var(--sage)"
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              ) : null}
              <rect
                x={padL + i * slot}
                y={0}
                width={slot}
                height={H}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={-1}
              />
              {(days.length - 1 - i) % labelEvery === 0 ? (
                <text x={x + barW / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">
                  {formatKey(d.date, { month: "short", day: "numeric" })}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {h ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] shadow-md"
          style={{ left: `${((padL + hover! * slot + slot / 2) / W) * 100}%` }}
        >
          <p className="font-bold">{formatKey(h.date, { weekday: "short", month: "short", day: "numeric" })}</p>
          <p className="text-muted">{h.total ? `${h.done} of ${h.total} steps` : "Not tracked"}</p>
        </div>
      ) : null}
    </div>
  );
}

type Point = { date: string; skin: number | null; stress: number | null };

/** Skin and stress, both on the same 1–5 scale. Legend plus end labels; gaps where nothing was logged. */
export function SkinStressLines({ points }: { points: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 220;
  const padL = 28;
  const padR = 56;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padB - 12;
  const x = (i: number) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => 12 + innerH - ((v - 1) / 4) * innerH;

  const path = (key: "skin" | "stress") => {
    let d = "";
    let pen = false;
    points.forEach((p, i) => {
      const v = p[key];
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i)},${y(v)} `;
      pen = true;
    });
    return d;
  };

  const last = (key: "skin" | "stress") => {
    for (let i = points.length - 1; i >= 0; i--) if (points[i][key] !== null) return { i, v: points[i][key]! };
    return null;
  };
  const series = [
    { key: "skin" as const, label: "Skin", color: "var(--chart-skin)" },
    { key: "stress" as const, label: "Stress", color: "var(--chart-stress)" },
  ];
  const ends = series.map((s) => ({ ...s, end: last(s.key) }));
  // Keep end labels from colliding
  if (ends[0].end && ends[1].end && Math.abs(y(ends[0].end.v) - y(ends[1].end.v)) < 14) {
    ends[1] = { ...ends[1], end: { ...ends[1].end, v: ends[1].end.v + (ends[1].end.v >= ends[0].end.v ? 0.35 : -0.35) } };
  }
  const h = hover !== null ? points[hover] : null;

  return (
    <div>
      <ul className="mb-2 flex gap-4 text-[13px]" aria-label="Legend">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden />
            {s.label} (1 = {s.key === "skin" ? "rough" : "calm"}, 5 = {s.key === "skin" ? "glowing" : "overwhelmed"})
          </li>
        ))}
      </ul>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Skin rating and stress level over time">
          {[1, 2, 3, 4, 5].map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
                {t}
              </text>
            </g>
          ))}
          {hover !== null ? <line x1={x(hover)} x2={x(hover)} y1={12} y2={12 + innerH} stroke="var(--muted)" strokeWidth="1" /> : null}
          {series.map((s) => (
            <g key={s.key}>
              <path d={path(s.key)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {points.map((p, i) =>
                p[s.key] !== null ? (
                  <circle key={i} cx={x(i)} cy={y(p[s.key]!)} r={hover === i ? 5 : 3} fill={s.color} stroke="var(--surface)" strokeWidth="2" />
                ) : null,
              )}
            </g>
          ))}
          {ends.map((s) =>
            s.end ? (
              <text key={s.key} x={x(s.end.i) + 9} y={y(s.end.v) + 4} fontSize="12" fontWeight="700" fill="var(--ink)">
                {s.label}
              </text>
            ) : null,
          )}
          {points.map((p, i) => (
            <rect
              key={p.date}
              x={x(i) - innerW / Math.max(points.length - 1, 1) / 2}
              y={0}
              width={innerW / Math.max(points.length - 1, 1)}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
          <text x={padL} y={H - 6} fontSize="11" fill="var(--muted)">
            {formatKey(points[0].date, { month: "short", day: "numeric" })}
          </text>
          <text x={W - padR} y={H - 6} fontSize="11" textAnchor="end" fill="var(--muted)">
            {formatKey(points[points.length - 1].date, { month: "short", day: "numeric" })}
          </text>
        </svg>
        {h ? (
          <div
            className="pointer-events-none absolute top-6 z-10 -translate-x-1/2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] shadow-md"
            style={{ left: `${(x(hover!) / W) * 100}%` }}
          >
            <p className="font-bold">{formatKey(h.date, { weekday: "short", month: "short", day: "numeric" })}</p>
            <p>Skin: {h.skin ?? "–"}</p>
            <p>Stress: {h.stress ?? "–"}</p>
          </div>
        ) : null}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-bold text-muted">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-bold">Day</th>
              <th className="py-1 font-bold">Skin</th>
              <th className="py-1 font-bold">Stress</th>
            </tr>
          </thead>
          <tbody>
            {points
              .filter((p) => p.skin !== null || p.stress !== null)
              .map((p) => (
                <tr key={p.date} className="border-t border-line">
                  <td className="py-1">{formatKey(p.date, { month: "short", day: "numeric" })}</td>
                  <td className="py-1">{p.skin ?? "–"}</td>
                  <td className="py-1">{p.stress ?? "–"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
