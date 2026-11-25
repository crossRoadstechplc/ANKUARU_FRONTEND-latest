import { describe, expect, it } from "vitest";
import { forexTimestamp, forexTrend } from "@/features/marketplace/lib/forex-trend";

describe("forex trend calendar ranges", () => {
  it.each([
    [7, "2026-11-17"],
    [30, "2026-10-25"],
    [90, "2026-08-26"],
    [365, "2025-11-24"],
  ])("uses the full %s-day period even with sparse history", (range, first) => {
    const before = new Date(forexTimestamp(first) - 86_400_000).toISOString().slice(0, 10);
    const trend = forexTrend([{ date: "2026-11-23" }, { date: before }, { date: first }], range)!;
    expect(trend.start).toBe(forexTimestamp(first));
    expect(trend.end).toBe(forexTimestamp("2026-11-23"));
    expect(trend.points.map((point) => point.date)).toEqual([first, "2026-11-23"]);
  });

  it("preserves calendar spacing across missing publication days", () => {
    const trend = forexTrend(
      [{ date: "2026-11-17" }, { date: "2026-11-18" }, { date: "2026-11-23" }],
      7,
    )!;
    expect(trend.points[1]!.timestamp - trend.points[0]!.timestamp).toBe(86_400_000);
    expect(trend.points[2]!.timestamp - trend.points[1]!.timestamp).toBe(5 * 86_400_000);
    expect(trend.ticks).toHaveLength(7);
  });

  it.each([
    ["2024-03-01", "2023-03-02"],
    ["2024-02-29", "2023-03-01"],
    ["2025-02-28", "2024-02-29"],
  ])("uses a calendar year ending %s, including leap days", (end, start) => {
    expect(forexTrend([{ date: end }], 365)!.start).toBe(forexTimestamp(start));
  });

  it("uses monthly ticks for the yearly range", () => {
    const trend = forexTrend([{ date: "2026-11-23" }], 365)!;
    expect(trend.ticks).toHaveLength(12);
    expect(trend.ticks.every((tick) => new Date(tick).getUTCDate() === 1)).toBe(true);
  });

  it("handles all history, a single publication, and empty history", () => {
    const trend = forexTrend([{ date: "2020-01-01" }, { date: "2026-11-23" }], Infinity)!;
    expect(trend.start).toBe(forexTimestamp("2020-01-01"));
    expect(trend.points).toHaveLength(2);
    expect(forexTrend([{ date: "2026-11-23" }], Infinity)!.ticks).toHaveLength(1);
    expect(forexTrend([], 7)).toBeNull();
  });
});
