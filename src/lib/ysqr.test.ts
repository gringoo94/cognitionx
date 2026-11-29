import { describe, expect, it } from "vitest";
import { ysqr, ysqrProfile, ysqrSchemaStatus } from "@/data/tests/ysqr";
import { YSQR_SCHEMAS } from "@/data/tests/ysqrItems";

describe("YSQ-R (official RU scorer V4.5)", () => {
  it("has 116 items in both wordings, covered once by 20 schemas", () => {
    expect(ysqr.questions).toHaveLength(116);
    for (const v of ysqr.questionVariants ?? []) expect(v.questions).toHaveLength(116);
    expect(YSQR_SCHEMAS).toHaveLength(20);
    const items = ysqr.subscales!.flatMap((s) => s.items).sort((a, b) => a - b);
    expect(items).toEqual(Array.from({ length: 116 }, (_, i) => i + 1));
  });

  it("uses the scorer's item ranges for the split schemas", () => {
    const byKey = Object.fromEntries(ysqr.subscales!.map((s) => [s.key, s.items]));
    expect(byKey.flc).toEqual([68, 69, 70, 71]);
    expect(byKey.ec).toEqual([72, 73, 74, 75, 76]);
    expect(byKey.pus).toEqual([108, 109, 110, 111, 112]);
    expect(byKey.puo).toEqual([113, 114, 115, 116]);
  });

  it("elevates a schema when its mean is 4 or higher", () => {
    expect(ysqrSchemaStatus([4, 4, 4, 4, 4], [1, 2, 3, 4, 5]).elevated).toBe(true);
    expect(ysqrSchemaStatus([4, 4, 4, 4, 3], [1, 2, 3, 4, 5]).elevated).toBe(false);
  });

  it("elevates a schema when at least half of answers are 5 or 6", () => {
    // 4 items, two answered 6, mean 3.5 -> elevated by the 50% rule
    expect(ysqrSchemaStatus([6, 6, 1, 1], [1, 2, 3, 4]).elevated).toBe(true);
    // 5 items, two answered 6 (40%), mean 3 -> not elevated
    expect(ysqrSchemaStatus([6, 6, 1, 1, 1], [1, 2, 3, 4, 5]).elevated).toBe(false);
  });

  it("counts elevated schemas in the result", () => {
    const answers = Array(116).fill(1);
    for (let q = 1; q <= 5; q++) answers[q - 1] = 5; // emotional deprivation
    expect(ysqrProfile(answers).filter((p) => p.elevated).map((p) => p.key)).toEqual(["ed"]);
    expect(ysqr.scoring(answers).levelLabel).toBe("Повышено схем: 1 из 20");
    expect(ysqr.scoring(Array(116).fill(1)).levelLabel).toBe("Повышенных схем не выявлено");
  });
});
