import { describe, expect, it } from "vitest";
import { counterGroups, durationParts, elapsedParts, idleParts } from "../../src/client/counter";
import type { CounterPart } from "../../src/client/types";

describe("counter parts", () => {
  it("splits elapsed time into captioned parts", () => {
    expect(elapsedParts({ days: 3, hours: 4, minutes: 12, seconds: 9 })).toEqual([
      { value: "3", unit: "天", caption: "DAYS" },
      { value: "04", unit: "時", caption: "HRS" },
      { value: "12", unit: "分", caption: "MIN" },
      { value: "09", unit: "秒", caption: "SEC" },
    ]);
  });

  it("keeps hours past a day in a duration", () => {
    expect(durationParts(42 * 3600 + 13 * 60 + 5).map((p) => `${p.value}${p.unit}${p.caption}`)).toEqual([
      "42時HRS",
      "13分MIN",
      "05秒SEC",
    ]);
  });

  it("keeps the minutes and seconds together, apart from the rest", () => {
    const units = (groups: CounterPart[][]) => groups.map((group) => group.map((part) => part.unit).join(""));
    expect(units(counterGroups(elapsedParts({ days: 3, hours: 4, minutes: 12, seconds: 9 })))).toEqual(["天時", "分秒"]);
    expect(units(counterGroups(durationParts(42 * 3600)))).toEqual(["時", "分秒"]);
  });

  it("makes one group when nothing comes before the minutes and seconds", () => {
    const parts = durationParts(0).slice(1);
    expect(counterGroups(parts)).toEqual([parts]);
  });

  it("shows -- in every tile while idle", () => {
    expect(idleParts("last").map((p) => p.value)).toEqual(["--", "--", "--", "--"]);
    expect(idleParts("recent").map((p) => p.unit)).toEqual(["時", "分", "秒"]);
  });
});
