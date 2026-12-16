import { describe, expect, it } from "vitest";
import { parseSlideRanges, slideNumberAtLine } from "./slideRanges";

describe("parseSlideRanges", () => {
  it("finds ordinary Slidev separators", () => {
    expect(parseSlideRanges("# One\n\n---\n\n# Two\n")).toEqual([
      { end: 2, index: 0, start: 0 },
      { end: 6, index: 1, start: 3 },
    ]);
  });

  it("keeps document and per-slide frontmatter with their slides", () => {
    const source = [
      "---",
      "theme: default",
      "---",
      "",
      "# One",
      "",
      "---",
      "",
      "# Two",
      "",
      "---",
      "layout: center",
      "---",
      "",
      "# Three",
      "",
    ].join("\n");

    expect(parseSlideRanges(source)).toEqual([
      { end: 6, index: 0, start: 0 },
      { end: 10, index: 1, start: 7 },
      { end: 16, index: 2, start: 10 },
    ]);
  });

  it("ignores separators inside fenced code blocks", () => {
    const source = [
      "# One",
      "",
      "````md",
      "---",
      "```",
      "````",
      "",
      "---",
      "",
      "# Two",
    ].join("\n");

    expect(parseSlideRanges(source)).toEqual([
      { end: 7, index: 0, start: 0 },
      { end: 10, index: 1, start: 8 },
    ]);
  });

  it("ignores separators inside multiline HTML comments", () => {
    const source = ["# One", "<!--", "---", "-->", "---", "# Two"].join("\n");

    expect(parseSlideRanges(source)).toEqual([
      { end: 4, index: 0, start: 0 },
      { end: 6, index: 1, start: 4 },
    ]);
  });
});

describe("slideNumberAtLine", () => {
  it("starts numbering after hidden deck metadata", () => {
    const source = [
      "---",
      "theme: default",
      "hide: true",
      "---",
      "",
      "# Metadata",
      "",
      "---",
      "",
      "# Title slide",
      "",
      "---",
      "",
      "# Second slide",
    ].join("\n");

    expect(slideNumberAtLine(source, 5)).toBe(1);
    expect(slideNumberAtLine(source, 9)).toBe(1);
    expect(slideNumberAtLine(source, 13)).toBe(2);
  });

  it("keeps the previous visible number through hidden and disabled slides, including the last slide", () => {
    const source = [
      "# One",
      "---",
      "",
      "# Two",
      "---",
      "hide: true",
      "---",
      "# Hidden",
      "---",
      "disabled: true",
      "---",
      "# Disabled",
      "---",
      "",
      "# Three",
      "---",
      "hide: true",
      "---",
      "# Last",
    ].join("\n");

    expect(parseSlideRanges(source)).toEqual([
      { end: 1, index: 0, start: 0 },
      { end: 4, index: 1, start: 2 },
      { end: 15, index: 2, start: 13 },
    ]);
    expect(slideNumberAtLine(source, 7)).toBe(2);
    expect(slideNumberAtLine(source, 11)).toBe(2);
    expect(slideNumberAtLine(source, 14)).toBe(3);
    expect(slideNumberAtLine(source, 18)).toBe(3);
  });

  it.each([
    ['hide: "true"', 1],
    ['hide: "false"', 1],
    ["hide: false", 2],
    ["hideInToc: true", 2],
    ["options: { hide: true }", 2],
    ["src: ./other.md\nhide: true", 1],
  ])("matches Slidev visibility for %s", (flags, count) => {
    const source = `---\n${flags}\n---\n# One\n---\n\n# Two`;
    expect(parseSlideRanges(source)).toHaveLength(count);
  });

  it("recognizes fenced YAML only at the start of a slide", () => {
    const yaml = ["```yaml", "hide: true", "```"].join("\n");
    const source = `# One\n${yaml}\n---\n\n${yaml}\n# Hidden`;
    expect(parseSlideRanges(source)).toHaveLength(1);
  });
});
