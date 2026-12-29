import type { CSSProperties } from "react";
import { Node } from "@/components/automation/Node";
import type { Workflow } from "@/data/workflows";

const f = (n: number) => `calc(var(--f) * ${n})`;
const at = (x: number, y: number): CSSProperties => ({ position: "absolute", left: f(x), top: f(y) });

export const Source = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="flow-source">
    {children}
  </a>
);

/** Where a step leads, in words: seen on a narrow screen, and read out where the lines are drawn. */
function Routes({ w, i, narrow }: { w: Workflow; i: number; narrow: boolean }) {
  const next = w.order[w.order.indexOf(i) + 1];
  const out = w.routes.filter(([from, to, why]) => from === i && !(narrow && !why && to === next && !w.side.includes(to)));
  if (!out.length) return null;
  return (
    <ul className={narrow ? "flow-routes" : "sr-only"}>
      {out.map(([, to, why]) => (
        <li key={to}>
          {why ?? "Then"}{" "}
          <svg viewBox="0 0 16 10" role="img" aria-label="goes to">
            <path d="M0 5h11M10 1l5 4-5 4z" fill="currentColor" stroke="currentColor" />
          </svg>{" "}
          <b>{w.steps[to].title}</b>
        </li>
      ))}
    </ul>
  );
}

const Evidence = ({ w }: { w: Workflow }) => (
  <>
    <h3>Published evidence</h3>
    <p className="flow-figure">{w.evidence.figure}</p>
    <p>{w.evidence.text}</p>
    <Source href={w.evidence.href}>{w.evidence.source}</Source>
  </>
);

/** A whole workflow as the Figma file draws it. Where the diagram would be too small to read, its steps stand in one line. */
export function Flow({ w, narrow }: { w: Workflow; narrow: boolean }) {
  if (narrow)
    return (
      <>
        <ol className="flow">
          {w.order.map((i) => (
            <li key={i} data-side={w.side.includes(i) || undefined}>
              <Node step={w.steps[i]} />
              <Routes w={w} i={i} narrow />
            </li>
          ))}
        </ol>
        <div className="flow-evidence">
          <Evidence w={w} />
        </div>
      </>
    );

  const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, pathLength: 1, strokeDasharray: "1 1" };
  return (
    <div className="stage-box">
      <div className="flow-stage" style={{ height: f(w.height) }}>
        <svg viewBox={`0 0 1488 ${w.height}`} aria-hidden className="absolute inset-0 size-full overflow-visible">
          {w.group && <rect x={w.group[0]} y={w.group[1]} width={w.group[2]} height={w.group[3]} rx={14} fill="currentColor" fillOpacity={0.08} />}
          {w.lines.map((d) => (
            <path key={d} data-draw d={d} {...line} />
          ))}
          <path data-tip d={w.arrows} fill="currentColor" />
        </svg>
        <ul aria-hidden data-tip className="flow-labels">
          {w.labels.map(([text, x, y]) => (
            <li key={`${x} ${y}`} style={at(x, y)}>
              {text}
            </li>
          ))}
        </ul>
        <ol>
          {w.order.map((i) => {
            const [x, y, width, height] = w.steps[i].at;
            return (
              <li key={i} style={{ ...at(x, y), width: f(width), height: f(height) }}>
                <Node step={w.steps[i]} />
                <Routes w={w} i={i} narrow={false} />
              </li>
            );
          })}
        </ol>
        <div data-tip className="flow-evidence" style={{ ...at(...w.evidence.at), width: f(240) }}>
          <Evidence w={w} />
        </div>
      </div>
    </div>
  );
}
