import { describe, expect, it } from "vitest";
import { ysqr } from "@/data/tests/ysqr";
import { ecr } from "@/data/tests/ecr";
import { subscaleMeanSummary } from "@/lib/testScoring";

describe("dimensional PDF score summary", () => {
  it("reports 20 YSQ-R schema means on the 1–6 scale", () => {
    expect(subscaleMeanSummary(ysqr)).toEqual({ count: 20, min: 1, max: 6 });
  });

  it("retains two ECR-S means on the 1–7 scale", () => {
    expect(subscaleMeanSummary(ecr)).toEqual({ count: 2, min: 1, max: 7 });
  });
});