import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import AnswerMarkdown from "@/app/_components/AnswerMarkdown";
import { CitationContext } from "@/app/_components/CitationContext";

const sources = [
  { title: "Page one", url: "https://one.test/a", content: "" },
  { title: "Page two", url: "https://two.test/b", content: "" },
];
const render = (answer: string) =>
  renderToStaticMarkup(
    <CitationContext value={{ sources, selectedId: null, select: () => {} }}>
      <AnswerMarkdown answer={answer} />
    </CitationContext>
  );

test("turns citations into buttons for their source", () => {
  const html = render("Fact [1][2]. **Bold** [2].");
  expect(html.match(/<button /g)).toHaveLength(3);
  expect(html).toContain('aria-label="Source 1: Page one"');
  expect(html).toContain("<strong>Bold</strong>");
});

test("handles every number in a grouped citation", () => {
  const html = render("Fact [1, 2] and [2,1].");
  expect(html.match(/<button /g)).toHaveLength(4);
  expect(html).not.toContain(">[");
});

test("leaves code and unknown source numbers alone", () => {
  const html = render("Use `items[1]` and [9].");
  expect(html).not.toContain("<button ");
  expect(html).toContain("items[1]");
  expect(html).toContain("and [9].");
});

test("never shows links, images or HTML that a web page slipped in", () => {
  const html = render(
    "[click](https://evil.test) ![x](https://evil.test/pixel) <script>alert(1)</script> [js](javascript:alert(1))"
  );
  expect(html).not.toMatch(/<a |<img|<script|<button /);
  expect(html).not.toContain('href="');
});
