/** Points of an absolute M/L/H/V polyline (what the Figma exports use), flat: x0, y0, x1, y1, … */
export function parsePoly(d: string): number[] {
  const out: number[] = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHV])([^MLHV]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === "H") for (const v of n) out.push((x = v), y);
    else if (cmd === "V") for (const v of n) out.push(x, (y = v));
    else for (let i = 0; i < n.length; i += 2) out.push((x = n[i]), (y = n[i + 1]));
  }
  return out;
}

/** A polyline path back from flat points. */
export function toD(p: ArrayLike<number>) {
  let s = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  for (let i = 2; i < p.length; i += 2) s += `L${p[i].toFixed(1)} ${p[i + 1].toFixed(1)}`;
  return s;
}
