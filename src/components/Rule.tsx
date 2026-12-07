import { u, xAt } from "@/lib/stage";

/**
 * A piece of the horizontal thread from x1 to x2 (Figma px), centred on y.
 * 0 and 1440 stick to the screen edges; other ends follow `anchor`
 * (default: the nearer edge) so the line meets the art it runs into.
 */
export function Rule({
  x1,
  x2,
  y = 512,
  weight = 1,
  color = "#000",
  anchor,
  className,
  base = "50%",
}: {
  x1: number;
  x2: number;
  y?: number;
  weight?: number;
  color?: string;
  anchor?: "l" | "c" | "r";
  className?: string;
  /** where y = 512 lands; a CSS length */
  base?: string;
}) {
  const at = (x: number) => (x <= 0 ? "0px" : x >= 1440 ? "100%" : xAt(x, anchor ?? (x < 720 ? "l" : "r")));
  return (
    <div
      aria-hidden
      className={`absolute ${className ?? ""}`}
      style={{
        left: at(x1),
        right: `calc(100% - ${at(x2)})`,
        top: `calc(${base} + ${u(y - 512 - weight / 2)})`,
        height: `max(1px, ${u(weight)})`,
        background: color,
      }}
    />
  );
}
