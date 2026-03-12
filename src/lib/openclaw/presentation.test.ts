import { describe, expect, it } from "vitest";

import { formatOpenClawModeLabel } from "./presentation";

describe("formatOpenClawModeLabel", () => {
  it("returns a neutral loading label when mode is not known yet", () => {
    expect(formatOpenClawModeLabel(null, true)).toBe("loading");
  });

  it("returns the resolved mode once loading is finished", () => {
    expect(formatOpenClawModeLabel("gateway", false)).toBe("gateway");
    expect(formatOpenClawModeLabel("mock", false)).toBe("mock");
  });
});
