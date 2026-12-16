import { describe, expect, it } from "vitest";
import { clamp01, gazeAim, smooth } from "../../src/lib/avatar/math";

const origin = { x: 500, y: 150 };
const anchor = { top: 100, bottom: 200 };

describe("Gaze Girl gaze mapping", () => {
  it("keeps the face neutral when the pointer is on the eye origin", () => {
    expect(gazeAim({ pointer: origin, origin, radius: 450, anchor })).toEqual({ a: 0, b: 0 });
    expect(gazeAim({ pointer: null, origin, radius: 450, anchor })).toEqual({ a: 0, b: 0 });
  });

  it("follows leftward movement only while the pointer is in the anchor band", () => {
    expect(
      gazeAim({
        pointer: { x: -260, y: 150 },
        origin,
        radius: 450,
        anchor,
      }).a,
    ).toBe(1);
    expect(
      gazeAim({
        pointer: { x: -260, y: 260 },
        origin,
        radius: 450,
        anchor,
      }).a,
    ).toBe(0);
    expect(
      gazeAim({
        pointer: { x: 800, y: 150 },
        origin,
        radius: 450,
        anchor,
      }).a,
    ).toBe(0);
  });

  it("follows upward movement and fades it at the attention-radius edge", () => {
    expect(
      gazeAim({
        pointer: { x: origin.x, y: origin.y - 180 },
        origin,
        radius: 450,
        anchor,
      }).b,
    ).toBe(1);
    expect(
      gazeAim({
        pointer: { x: origin.x, y: origin.y + 180 },
        origin,
        radius: 450,
        anchor,
      }).b,
    ).toBe(0);
    expect(
      gazeAim({
        pointer: { x: origin.x, y: origin.y - 450 },
        origin,
        radius: 450,
        anchor,
      }).b,
    ).toBe(0);
  });

  it("uses the supplied smoothstep curve and clamps its input", () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(smooth(0)).toBe(0);
    expect(smooth(0.5)).toBe(0.5);
    expect(smooth(1)).toBe(1);
  });
});
