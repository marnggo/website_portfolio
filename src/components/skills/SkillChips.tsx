"use client";

import type Matter from "matter-js";
import { useEffect, useRef, type RefObject } from "react";
import { FRAME } from "@/components/skills/frame";
import { u } from "@/lib/stage";

const LANGS = ["C++", "Java", "Rust", "React", "Python", "TypeScript", "Go", "Swift", "Kotlin", "SQL", "C#", "Dart"];
const TYPED_MAX = 10; // words a visitor has dropped in; past this the oldest leaves, so the bucket never overflows
const CHIP_CLASS =
  "pointer-events-auto invisible absolute top-0 left-0 cursor-grab touch-none font-outfit font-black leading-none whitespace-nowrap text-black transition-colors duration-500 select-none active:cursor-grabbing";
// Inside the braces, in Figma frame px.
const LEFT = 845;
const RIGHT = 1185;
const FLOOR = 850;
const STEP = 1000 / 60;
const MAX_SPEED = 38; // px per step: a hard throw still lands back in the braces
const GREEN = "#17715a";
const HAND = 22; // the pointer's reach, as a ball that knocks the names about
const GLOW = 1400; // ms a touched name stays green

/** The physics, started once Matter.js has loaded; returns its cleanup. */
function run(el: HTMLDivElement, M: typeof Matter, addRef?: RefObject<((word: string) => void) | null>) {
  const chips = [...el.querySelectorAll<HTMLElement>("[data-chip]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { Engine, Bodies, Body, Composite, Constraint, Events } = M;
  const engine = Engine.create({ gravity: { y: 1.1 } });
  const k = () => el.offsetWidth / 1440;

  const wall = (x: number, y: number, w: number, h: number) => Bodies.rectangle(x, y, w, h, { isStatic: true });
  // Floor and two tall side walls, so thrown chips come back down into the braces.
  Composite.add(engine.world, [
    wall((LEFT + RIGHT) / 2, FLOOR + 50, 600, 100),
    wall(LEFT - 50, FLOOR - 1450, 100, 2900),
    wall(RIGHT + 50, FLOOR - 1450, 100, 2900),
    wall((LEFT + RIGHT) / 2, -650, 600, 100), // ceiling, above the screen
  ]);

  const sizes = chips.map((c) => [c.offsetWidth / k(), c.offsetHeight / k()]);
  const bodies = sizes.map(([w, h]) =>
    Bodies.rectangle(0, 0, w, h, { restitution: 0.25, friction: 0.4, density: 0.002 }),
  );
  const drop = (b: Matter.Body, i: number) => {
    Body.setPosition(b, { x: LEFT + 60 + Math.random() * (RIGHT - LEFT - 120), y: -80 - i * 45 }); // all start below the ceiling at -650
    Body.setAngle(b, (Math.random() - 0.5) * 0.8);
    Body.setVelocity(b, { x: 0, y: 0 });
    Body.setAngularVelocity(b, 0);
  };
  bodies.forEach(drop);

  // The pointer is a static ball; moving it with velocity lets it shove the names, and a touch turns one green.
  const PARK = { x: -500, y: -500 };
  const hand = Bodies.circle(PARK.x, PARK.y, HAND, { isStatic: true });
  let handTo = PARK;
  const touched = bodies.map(() => -Infinity);
  const touch = (b: Matter.Body) => {
    const i = bodies.indexOf(b);
    if (i >= 0) touched[i] = performance.now();
  };
  const onHit = (e: Matter.IEventCollision<Matter.Engine>) =>
    e.pairs.forEach(({ bodyA, bodyB }) => {
      if (bodyA === hand) touch(bodyB);
      if (bodyB === hand) touch(bodyA);
    });
  Events.on(engine, "collisionStart", onHit);
  Events.on(engine, "collisionActive", onHit);

  const render = () => {
    const s = k();
    bodies.forEach((b, i) => {
      const [w, h] = sizes[i];
      chips[i].style.transform = `translate(${(b.position.x - w / 2) * s}px, ${(b.position.y - h / 2) * s}px) rotate(${b.angle}rad)`;
      chips[i].style.visibility = "visible";
      chips[i].style.color = performance.now() - touched[i] < GLOW ? GREEN : "";
    });
  };

  let raf = 0;
  let last = 0;
  let acc = 0;
  let started = false;
  if (reduced) {
    // End state: let them settle off screen, then draw once. No drag and no loop.
    Composite.add(engine.world, bodies);
    for (let i = 0; i < 600; i++) Engine.update(engine, STEP);
    render();
  }
  const tick = (now: number) => {
    acc += Math.min(now - last, 50);
    last = now;
    // Every frame, so a still pointer has no speed.
    const { x, y } = hand.position;
    Body.setPosition(hand, handTo);
    Body.setVelocity(hand, { x: handTo.x - x, y: handTo.y - y });
    for (; acc >= STEP; acc -= STEP) Engine.update(engine, STEP);
    bodies.forEach((b) => {
      if (b.speed > MAX_SPEED) Body.setSpeed(b, MAX_SPEED);
      if (b.position.y > 1300 || b.position.x < -200 || b.position.x > 1640) drop(b, 0);
    });
    render();
    raf = requestAnimationFrame(tick);
  };
  // Start dropping when the panel comes into view; pause while it is off screen.
  const io = new IntersectionObserver(
    ([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      if (!started) Composite.add(engine.world, [...bodies, hand]);
      started = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    { threshold: 0.3 },
  );
  if (!reduced) io.observe(el.closest("section")!);

  // Drag: a constraint pins the grabbed point to the pointer; letting go keeps the velocity, so it throws.
  let drag: Matter.Constraint | null = null;
  const typed: HTMLElement[] = [];
  const world = (e: PointerEvent) => {
    // From the rendered box, so it holds when a parent scales the panel.
    const r = el.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * 1440) / r.width, y: ((e.clientY - r.top) * 1440) / r.width };
  };
  const wire = (chip: HTMLElement) => {
    const down = (e: PointerEvent) => {
      const i = chips.indexOf(chip);
      if (!started || reduced) return;
      chip.setPointerCapture(e.pointerId);
      const p = world(e);
      const b = bodies[i];
      handTo = PARK;
      touched[i] = Infinity; // green while held
      drag = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: 0.2, damping: 0.1, length: 0 });
      Composite.add(engine.world, drag);
    };
    const move = (e: PointerEvent) => {
      if (drag) drag.pointA = world(e);
    };
    const up = () => {
      if (drag) Composite.remove(engine.world, drag);
      drag = null;
      const i = chips.indexOf(chip);
      if (i >= 0) touched[i] = performance.now();
    };
    chip.addEventListener("pointerdown", down);
    chip.addEventListener("pointermove", move);
    chip.addEventListener("pointerup", up);
    chip.addEventListener("pointercancel", up);
    return () => {
      chip.removeEventListener("pointerdown", down);
      chip.removeEventListener("pointermove", move);
      chip.removeEventListener("pointerup", up);
      chip.removeEventListener("pointercancel", up);
    };
  };
  const offs = chips.map(wire);

  // A typed word becomes one more name, dropped from above the braces like the rest.
  if (addRef)
    addRef.current = (word: string) => {
      if (typed.length >= TYPED_MAX) {
        const old = typed.shift()!;
        const i = chips.indexOf(old);
        Composite.remove(engine.world, bodies[i]);
        [chips, bodies, sizes, touched].forEach((a) => a.splice(i, 1));
        offs.splice(i, 1)[0]();
        old.remove();
      }
      const chip = document.createElement("span");
      chip.className = CHIP_CLASS;
      chip.dataset.chip = "";
      chip.dataset.cursor = "throw";
      chip.style.fontSize = u(44);
      chip.textContent = word;
      el.append(chip);
      const size = [chip.offsetWidth / k(), chip.offsetHeight / k()];
      const b = Bodies.rectangle(0, 0, size[0], size[1], { restitution: 0.25, friction: 0.4, density: 0.002 });
      drop(b, 0);
      chips.push(chip);
      bodies.push(b);
      sizes.push(size);
      touched.push(performance.now()); // arrives green
      typed.push(chip);
      offs.push(wire(chip));
      if (started || reduced) Composite.add(engine.world, b);
      if (reduced) {
        for (let n = 0; n < 600; n++) Engine.update(engine, STEP);
        render();
      }
    };

  const section = el.closest("section")!;
  const hover = (e: PointerEvent) => {
    if (!drag) handTo = world(e);
  };
  const leave = () => (handTo = PARK);
  section.addEventListener("pointermove", hover);
  section.addEventListener("pointerleave", leave);

  return () => {
    if (addRef) addRef.current = null;
    cancelAnimationFrame(raf);
    io.disconnect();
    section.removeEventListener("pointermove", hover);
    section.removeEventListener("pointerleave", leave);
    offs.forEach((off) => off());
    Engine.clear(engine);
  };
}

/**
 * Software Engineering: language names fall into the braces (Matter.js); the pointer knocks them and turns them green;
 * drag and throw them. `addRef` receives a function that drops one more word in.
 */
export function SkillChips({ addRef }: { addRef?: RefObject<((word: string) => void) | null> }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    // Matter.js loads after hydration, off the first paint's critical path.
    import("matter-js").then(({ default: M }) => {
      if (!dead) stop = run(layer.current!, M, addRef);
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, [addRef]);

  return (
    <>
      <p className="sr-only">Languages: {LANGS.join(", ")}.</p>
      <div ref={layer} aria-hidden className="pointer-events-none" style={FRAME}>
        {LANGS.map((l) => (
          <span
            key={l}
            data-chip
            data-cursor="throw"
            className={CHIP_CLASS}
            style={{ fontSize: u(44) }}
          >
            {l}
          </span>
        ))}
      </div>
    </>
  );
}
