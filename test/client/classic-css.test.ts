import { expect, it } from "vitest";
import classicCss from "../../src/client/classic.css?raw";
import styleCss from "../../src/client/style.css?raw";

const PREFIX = ':root[data-theme="classic"]';

/** Splits a selector list at the commas outside () and [], so `:is(.a, .b)` stays one selector. */
function splitList(prelude: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < prelude.length; i++) {
    const char = prelude[i];
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === "," && depth === 0) {
      parts.push(prelude.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(prelude.slice(start));
  return parts.map((part) => part.trim());
}

/** The selectors of every style rule; the preludes of at-rules such as @media are skipped. */
function selectors(css: string): string[] {
  const found: string[] = [];
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // The prelude of a "{" is the text since the last "{", "}" or ";".
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === "{") {
      const prelude = source.slice(start, i).trim();
      if (!prelude.startsWith("@")) found.push(...splitList(prelude));
      start = i + 1;
    } else if (char === "}" || char === ";") {
      start = i + 1;
    }
  }
  return found;
}

it("scopes every classic rule to the classic theme", () => {
  const all = selectors(classicCss);
  expect(all.length).toBeGreaterThan(0);
  expect(all.filter((selector) => !selector.startsWith(PREFIX))).toEqual([]);
});

it("keeps the web fonts out of the classic theme", () => {
  expect(classicCss).toMatch(/--font-mono:\s*var\(--font-text\)/);
  expect(classicCss).toMatch(/--font-digits:\s*var\(--font-text\)/);
  const families = [styleCss, classicCss].flatMap((css) =>
    [...css.matchAll(/font-family:([^;]+);/g)].map((match) => match[1]?.trim() ?? ""),
  );
  expect(families.filter((family) => !/^var\(--font-(text|mono|digits)\)$/.test(family))).toEqual([]);
});
