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

interface Rule {
  /** The preludes of the at-rules around the rule, the outermost first. */
  atRules: string[];
  selectors: string[];
  declarations: [property: string, value: string][];
}

/** Every style rule of a stylesheet, the frames of a @keyframes included. Comments are left out. */
function rules(css: string): Rule[] {
  const found: Rule[] = [];
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // An at-rule's prelude, or the rule whose declarations are being read.
  const open: (string | Rule)[] = [];
  // A prelude or a declaration is the text since the last "{", "}" or ";".
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"' || char === "'") {
      const end = source.indexOf(char, i + 1);
      if (end === -1) break;
      i = end;
    } else if (char === "{") {
      const prelude = source.slice(start, i).trim();
      if (prelude.startsWith("@")) open.push(prelude);
      else {
        const atRules = open.filter((block): block is string => typeof block === "string");
        const rule: Rule = { atRules, selectors: splitList(prelude), declarations: [] };
        found.push(rule);
        open.push(rule);
      }
      start = i + 1;
    } else if (char === ";" || char === "}") {
      const block = open.at(-1);
      const declaration = source.slice(start, i).trim();
      if (typeof block === "object" && declaration) {
        const colon = declaration.indexOf(":");
        block.declarations.push([declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim()]);
      }
      if (char === "}") open.pop();
      start = i + 1;
    }
  }
  return found;
}

const selectors = (css: string) => rules(css).flatMap((rule) => rule.selectors);

it("reads the rules of a stylesheet with the at-rules around them", () => {
  const css = `
    /* .gone { color: red } */
    :root[data-theme="x"] .a, .b:is(.c, .d) > [title="e,f"] { color: var(--text); content: "; }" }
    @media (min-width: 1px) {
      .g { transition: color 1s; }
      @keyframes h { to { opacity: 0 } }
    }
    .i { }
  `;
  expect(rules(css)).toEqual([
    {
      atRules: [],
      selectors: [':root[data-theme="x"] .a', '.b:is(.c, .d) > [title="e,f"]'],
      declarations: [
        ["color", "var(--text)"],
        ["content", '"; }"'],
      ],
    },
    { atRules: ["@media (min-width: 1px)"], selectors: [".g"], declarations: [["transition", "color 1s"]] },
    { atRules: ["@media (min-width: 1px)", "@keyframes h"], selectors: ["to"], declarations: [["opacity", "0"]] },
    { atRules: [], selectors: [".i"], declarations: [] },
  ]);
});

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

it("paints the classic look with its own palette only", () => {
  // The colours of the design doc. A colour of the classic look is one of these, or one of the
  // variables the theme sets to them: On Air's red and tiles keep their own values in classic.
  const palette = ["#fff", "#333", "#555", "#000", "#6b6b6b", "#767676", "#ddd", "#b5413b"];
  const all = rules(classicCss);
  const theme = all.find((rule) => rule.selectors.length === 1 && rule.selectors[0] === PREFIX);
  const own = new Set(theme?.declarations.map(([property]) => property).filter((property) => property.startsWith("--")));
  expect(own.size).toBeGreaterThan(0);

  const values = all.flatMap((rule) => rule.declarations.map(([, value]) => value));
  const hexes = values.flatMap((value) => value.match(/#[\da-f]+\b/gi) ?? []);
  expect(hexes.filter((hex) => !palette.includes(hex.toLowerCase()))).toEqual([]);
  expect(values.filter((value) => /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i.test(value))).toEqual([]);
  const used = values.flatMap((value) => [...value.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]));
  expect(used.filter((name) => name !== "--font-text" && !own.has(name ?? ""))).toEqual([]);
});

it("draws a bottom border only under the input and the example", () => {
  // A link or a button 44px tall has its line drawn under its words, with text-decoration: a bottom
  // border would lie at the foot of the box, away from them. The input's line is a border, and so is
  // the dashed one of the example in the hint, which is exempt from the 44px minimum.
  const bordered = rules(classicCss).filter((rule) =>
    rule.declarations.some(([property, value]) => /^border-(bottom|block-end)/.test(property) && !/^(0|none)\b/.test(value)),
  );
  expect(bordered.length).toBeGreaterThan(0);
  const allowed = /^:root\[data-theme="classic"\] (\.lookup input|\.example)\b/;
  expect(bordered.flatMap((rule) => rule.selectors).filter((selector) => !allowed.test(selector))).toEqual([]);
});

it.each([
  ["style.css", styleCss],
  ["classic.css", classicCss],
])("moves nothing in %s for a visitor who asks for reduced motion", (_, css) => {
  const moving = rules(css).filter((rule) => rule.declarations.some(([property]) => /^(animation|transition)\b/.test(property)));
  expect(moving.length).toBeGreaterThan(0);
  const ungated = moving.filter(
    (rule) => !rule.atRules.some((atRule) => /^@media \(prefers-reduced-motion: no-preference\)$/.test(atRule)),
  );
  expect(ungated.flatMap((rule) => rule.selectors)).toEqual([]);
});
