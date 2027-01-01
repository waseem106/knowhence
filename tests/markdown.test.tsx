import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import AnswerMarkdown from "@/app/_components/AnswerMarkdown";

const sources = [
  { title: "Page one", url: "https://one.test/a?x=1&y=2", content: "" },
  { title: "Page two", url: "https://two.test/b", content: "" },
];
const render = (answer: string) =>
  renderToStaticMarkup(<AnswerMarkdown answer={answer} sources={sources} />);

test("turns citations into links to their source", () => {
  const html = render("Fact [1][2]. **Bold** [2].");
  expect(html.match(/<a /g)).toHaveLength(3);
  expect(html).toContain('href="https://one.test/a?x=1&amp;y=2"');
  expect(html).toContain("<strong>Bold</strong>");
});

test("links every number in a grouped citation", () => {
  const html = render("Fact [1, 2] and [2,1].");
  expect(html.match(/<a /g)).toHaveLength(4);
  expect(html).not.toContain("[");
});

test("leaves code and unknown source numbers alone", () => {
  const html = render("Use `items[1]` and [9].");
  expect(html).not.toContain("<a ");
  expect(html).toContain("items[1]");
});

test("never shows links, images or HTML that a web page slipped in", () => {
  const html = render(
    "[click](https://evil.test) ![x](https://evil.test/pixel) <script>alert(1)</script> [js](javascript:alert(1))"
  );
  expect(html).not.toMatch(/<a |<img|<script/);
  expect(html).not.toContain('href="');
});
