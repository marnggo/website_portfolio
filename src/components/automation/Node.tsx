import Image from "next/image";
import { KINDS, type Step } from "@/data/workflows";

export const Logos = ({ files }: { files: string[] }) => (
  <span className="node-icons" aria-hidden>
    {files.map((file) => (
      <span key={file}>
        <Image src={`/logos/${file}`} alt="" width={40} height={40} loading="eager" unoptimized draggable={false} />
      </span>
    ))}
  </span>
);

/** One step of a workflow, with everything it says in the Figma file and the logos of the apps it names. */
export function Node({ step }: { step: Step }) {
  const { name, band, ink } = KINDS[step.kind];
  return (
    <article data-flip className="node">
      <p className="node-kind" style={{ background: band, color: ink }}>
        {name}
      </p>
      <div className="node-body">
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {step.schema && <pre>{step.schema}</pre>}
        {step.tools && (
          <div className="node-tools">
            {step.icons && <Logos files={step.icons} />}
            <p>{step.tools}</p>
          </div>
        )}
      </div>
    </article>
  );
}
