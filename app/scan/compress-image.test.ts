import { describe, it, expect } from "vitest";
import { fitWithin } from "./compress-image";

describe("fitWithin", () => {
  it("shrinks a landscape photo so the width fits", () => {
    expect(fitWithin(4032, 3024, 2048)).toEqual({ width: 2048, height: 1536 });
  });

  it("shrinks a tall receipt photo so the height fits", () => {
    expect(fitWithin(3024, 4032, 2048)).toEqual({ width: 1536, height: 2048 });
  });

  it("never enlarges a small photo", () => {
    expect(fitWithin(800, 1200, 2048)).toEqual({ width: 800, height: 1200 });
  });
});
