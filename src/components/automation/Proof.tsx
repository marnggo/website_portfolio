import { Source } from "@/components/automation/Flow";
import { Logos } from "@/components/automation/Node";
import { contactEmail } from "@/data/projects";
import { faults, showcase, workflows, type Workflow } from "@/data/workflows";

const built = workflows.filter((w) => w.tests);

/** What the workflow did when it was tested; a design says that it has not been. */
export function Tests({ w, onPick }: { w: Workflow; onPick: (id: string) => void }) {
  const t = w.tests;
  if (!t)
    return (
      <>
        <h2 className="case-h2">Designed, and not built yet</h2>
        <p className="case-body auto-lede">This workflow is a complete design, ready to be piloted with a client, so it has no test results of its own. These three are built and tested:</p>
        <ul className="built">
          {built.map((b) => (
            <li key={b.id}>
              <a
                href={`#${b.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPick(b.id);
                }}
              >
                <b>{b.full}</b>
                <span>
                  {b.tests!.stats[0][0]} {b.tests!.stats[0][1]}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </>
    );
  return (
    <>
      <h2 className="case-h2">Test results</h2>
      <div className="auto-lede made">
        <Logos files={["n8n.svg", "claude.svg"]} />
        <p className="case-body">{t.note}</p>
      </div>
      <dl className="stats">
        {t.stats.map(([figure, text]) => (
          <div key={text}>
            <dt className="mask">
              <span data-up>{figure}</span>
            </dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <h3 className="auto-h3">{t.heading}</h3>
      <ul className="examples">
        {t.examples.map(([said, did, how]) => (
          <li key={did}>
            <blockquote style={{ background: w.color, color: w.ink }}>{said}</blockquote>
            <h4>{did}</h4>
            <p>{how}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

const LEVELS = ["Low", "Medium", "High"];

/** What the problem costs, what others measured, how a pilot would settle it, and what it takes to build. */
export function Case({ w }: { w: Workflow }) {
  const { before, after } = w.change;
  const size = (s: string) => parseFloat(s);
  const most = Math.max(size(before[0]), size(after[0]));
  const level = LEVELS.indexOf(w.complexity) + 1;
  return (
    <>
      <h2 className="case-h2">The case for it</h2>
      <p className="case-body auto-lede">{showcase.note}</p>
      <div className="case-grid">
        <section>
          <h3>What the problem costs</h3>
          <p className="big">{w.cost.figure}</p>
          <p>{w.cost.text}</p>
          <Source href={w.cost.href}>{w.cost.source}</Source>
        </section>
        <section>
          <h3>Before and after</h3>
          <dl className="change">
            {[before, after].map(([figure, text], i) => (
              <div key={text}>
                <dt className="big">{figure}</dt>
                <dd>
                  <i aria-hidden data-grow data-after={i || undefined} style={{ width: `${(100 * size(figure)) / most}%` }} />
                  {text}
                </dd>
              </div>
            ))}
          </dl>
          <Source href={w.change.href}>{w.change.source}</Source>
        </section>
        <section>
          <h3>Prove it in a pilot</h3>
          <p>{w.pilot}</p>
          <p className="font-bold">{w.result}</p>
          <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(w.full)}`} className="pill auto-pill">
            Email me about this one
          </a>
        </section>
      </div>
      <dl className="build">
        <div>
          <dt>Recommended stack</dt>
          <dd>
            <Logos files={w.stackIcons} />
            {w.stack}
          </dd>
        </div>
        <div>
          <dt>Implementation complexity</dt>
          <dd className="level">
            <svg viewBox="0 0 26 14" aria-hidden>
              {LEVELS.map((l, i) => (
                <rect key={l} x={i * 9} width={6} height={14} rx={1.5} fill="currentColor" opacity={i < level ? 1 : 0.22} />
              ))}
            </svg>
            {w.complexity}
          </dd>
        </div>
        <div>
          <dt>Time to value and quick win</dt>
          <dd>{w.start}</dd>
        </div>
      </dl>
    </>
  );
}

/** Every fault caused on purpose, and what each of the built workflows did about it. */
export function Faults({ id }: { id: string }) {
  return (
    <>
      <h2 className="case-h2">{faults.title}</h2>
      <p className="case-body auto-lede">{faults.note}</p>
      <table className="faults">
        <thead>
          <tr>
            <th scope="col">Problem</th>
            {built.map((b) => (
              <th key={b.id} scope="col" data-on={b.id === id || undefined}>
                {b.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {faults.rows.map(([problem, ...did]) => (
            <tr key={problem}>
              <th scope="row">{problem}</th>
              {did.map((text, i) => (
                <td key={built[i].id} data-label={built[i].name} data-on={built[i].id === id || undefined}>
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {faults.after.map((text) => (
        <p key={text} className="case-body auto-lede">
          {text}
        </p>
      ))}
    </>
  );
}
