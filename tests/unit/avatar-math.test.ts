import { describe, expect, it } from "vitest";
import { gazeZones } from "../../src/lib/avatar/math";

const origin = { x: 500, y: 150 };
const anchor = { top: 100, bottom: 200 };

describe("Gaze Girl trigger zones", () => {
  it("keeps the face neutral outside the trigger zones", () => {
    expect(gazeZones({ pointer: origin, origin, radius: 450, anchor })).toEqual({
      left: false,
      up: false,
    });
    expect(gazeZones({ pointer: null, origin, radius: 450, anchor })).toEqual({
      left: false,
      up: false,
    });
  });

  it("triggers a full left animation only inside the horizontal and anchor bands", () => {
    expect(
      gazeZones({
        pointer: { x: -260, y: 150 },
        origin,
        radius: 450,
        anchor,
      }).left,
    ).toBe(true);
    expect(
      gazeZones({
        pointer: { x: -260, y: 261 },
        origin,
        radius: 450,
        anchor,
      }).left,
    ).toBe(false);
    expect(
      gazeZones({
        pointer: { x: 480, y: 150 },
        origin,
        radius: 450,
        anchor,
      }).left,
    ).toBe(false);
    expect(
      gazeZones({
        pointer: { x: -700, y: 150 },
        origin,
        radius: 450,
        anchor,
        leftReach: 1100,
      }).left,
    ).toBe(false);
  });

  it("triggers a full upward animation only within its distance band", () => {
    expect(
      gazeZones({
        pointer: { x: origin.x, y: origin.y - 180 },
        origin,
        radius: 450,
        anchor,
      }).up,
    ).toBe(true);
    expect(
      gazeZones({
        pointer: { x: origin.x, y: origin.y - 100 },
        origin,
        radius: 450,
        anchor,
      }).up,
    ).toBe(false);
    expect(
      gazeZones({
        pointer: { x: origin.x, y: origin.y + 180 },
        origin,
        radius: 450,
        anchor,
      }).up,
    ).toBe(false);
    expect(
      gazeZones({
        pointer: { x: origin.x, y: origin.y - 450 },
        origin,
        radius: 450,
        anchor,
      }).up,
    ).toBe(false);
  });
});
