// node src/components/automation/line.check.mjs
import assert from "node:assert/strict";
import { DOWN, LINES, lineY, pose, seat, span } from "./line.ts";

for (const [W, H] of [[1440, 900], [1280, 600], [820, 1180], [390, 844], [320, 568]]) {
  const seats = Array.from({ length: 11 }, (_, r) => seat(r, 11, W, H));
  assert.equal(new Set(seats.map((s) => s.line)).size, LINES, "every line gets a disc");
  for (const s of seats) assert.ok(s.x - s.d / 2 > 0 && s.x + s.d / 2 < W && s.y > 0 && s.y < Math.max(H, 620), `seat off the screen at ${W}`);
  for (let i = 1; i < LINES; i++) assert.ok(lineY(i, W, H) > lineY(i - 1, W, H));
  for (let i = 0; i < LINES; i++) {
    const end = span(1, i, 11, W, H, 16);
    assert.ok(Math.abs(end.a - 16) < 1e-6 && Math.abs(end.b - (W - 16)) < 1e-6, "a finished line reaches both edges");
    for (let t = 0.2; t < 1; t += 0.05) assert.ok(span(t, i, 11, W, H, 16).a <= span(t, i, 11, W, H, 16).b);
  }
}
for (let i = 0; i < LINES; i++) {
  const [a, b] = [pose(0, i), pose(1, i)];
  assert.ok(pose(DOWN, i).tilt < 1e-6, `line ${i} still has a disc standing at DOWN`);
  assert.deepEqual([a.fly, a.tilt, a.under, a.grow], [0, 1, 0, 0]);
  assert.ok(b.fly === 1 && Math.abs(b.tilt) < 1e-9 && b.under === 1 && b.grow === 1, `line ${i} is not finished at the end`);
}
console.log("line ok");
