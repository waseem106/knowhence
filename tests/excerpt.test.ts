import { expect, test } from "vitest";
import { findExcerpt } from "@/lib/excerpt";

const page = `# List of tallest buildings in Pakistan This is a list of towers. The 70-floor building rises to 984 feet (300 metres). [...] ## Karachi
Karachi is the largest city. It was built by Habib Rafiq.`;

test("picks the sentence that matches the claim", () => {
  expect(findExcerpt(page, "It reaches a height of 300 metres (984 feet).")).toBe(
    "The 70-floor building rises to 984 feet (300 metres)."
  );
  expect(findExcerpt(page, "The contractor was Habib Rafiq.")).toBe("It was built by Habib Rafiq.");
});

test("only ever returns text that is in the source", () => {
  for (const claim of ["", "xyz", "Pakistan's tallest", "largest city"]) {
    const excerpt = findExcerpt(page, claim);
    expect(page.replace(/\s+/g, " ")).toContain(excerpt);
    expect(excerpt).not.toBe("");
  }
});

test("prefers a full sentence to a fragment", () => {
  const table = "Height\n(984 ft)\nThe tower rises to a height of 984 ft above the street.";
  expect(findExcerpt(table, "It is 984 ft tall")).toContain("The tower rises");
});

test("removes reference marks and link addresses", () => {
  const wiki = String.raw`It has 62 floors above ground.[\[11\]](#cite_note-:0-11) See **[the tower](https://x.test/a)** for its 62 floors and 7 more.`;
  const excerpt = findExcerpt(wiki, "62 floors above ground");
  expect(excerpt).toBe("It has 62 floors above ground.");
  expect(findExcerpt(wiki, "See the tower, 7 more")).toBe("See the tower for its 62 floors and 7 more.");
});

test("shortens very long sentences at a word", () => {
  const excerpt = findExcerpt(`Start ${"word ".repeat(100)}end`, "word");
  expect(excerpt.length).toBeLessThanOrEqual(261);
  expect(excerpt).toMatch(/word…$/);
});

test("works in other languages and with empty pages", () => {
  expect(findExcerpt("کراچی پاکستان کا شہر ہے۔", "کراچی")).toContain("کراچی");
  expect(findExcerpt("", "anything")).toBe("");
});
