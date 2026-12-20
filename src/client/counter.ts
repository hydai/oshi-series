import { type Elapsed, pad2, splitDuration } from "./format";
import type { Mode } from "./modes";
import type { CounterPart } from "./types";

/** Days, hours, minutes and seconds; only the days go unpadded. */
export function elapsedParts({ days, hours, minutes, seconds }: Elapsed): CounterPart[] {
  return [
    { value: String(days), unit: "天", caption: "DAYS" },
    { value: pad2(hours), unit: "時", caption: "HRS" },
    { value: pad2(minutes), unit: "分", caption: "MIN" },
    { value: pad2(seconds), unit: "秒", caption: "SEC" },
  ];
}

/** Hours (not capped at 24, not padded), minutes and seconds. */
export function durationParts(totalSeconds: number): CounterPart[] {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  return [
    { value: String(hours), unit: "時", caption: "HRS" },
    { value: pad2(minutes), unit: "分", caption: "MIN" },
    { value: pad2(seconds), unit: "秒", caption: "SEC" },
  ];
}

/**
 * The tiles in two groups: the last two (minutes and seconds) together, and the ones before them
 * (days and hours, or just the hours) in the other. A counter with nothing before them has only the
 * one group.
 */
export function counterGroups(parts: CounterPart[]): CounterPart[][] {
  return [parts.slice(0, -2), parts.slice(-2)].filter((group) => group.length > 0);
}

/** The tiles of a mode's counter with nothing in them yet: four for "last", three for "recent". */
export function idleParts(mode: Mode): CounterPart[] {
  const parts = mode === "last" ? elapsedParts({ days: 0, hours: 0, minutes: 0, seconds: 0 }) : durationParts(0);
  return parts.map((part) => ({ ...part, value: "--" }));
}
