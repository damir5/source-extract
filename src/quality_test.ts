import { assertEquals, assertGreater } from "@std/assert";
import { detectSpaSignals } from "./classify.ts";
import { scoreDocument, shouldFallbackToRendered } from "./quality.ts";

Deno.test("detectSpaSignals finds SPA markers", () => {
  const signals = detectSpaSignals(`
    <html><body><div id="root"></div><script type="module"></script><script src="/assets/app.js"></script></body></html>
  `);
  assertEquals(signals.includes("root-shell"), true);
  assertEquals(signals.includes("module-scripts"), true);
});

Deno.test("scoreDocument rewards article-like output", () => {
  const score = scoreDocument({
    title: "Strong article",
    author: null,
    publishedAt: null,
    markdown:
      "# Strong article\n\n[Link](https://example.com)\n\nParagraph one.\n\nParagraph two.\n\nParagraph three.\n\nParagraph four.\n\nParagraph five.\n",
    text:
      "Paragraph one.\n\nParagraph two.\n\nParagraph three.\n\nParagraph four.\n\nParagraph five.\n\n" +
      "Extra context ".repeat(400),
    articleHtml: "<article><p>Paragraph one</p></article>",
  });
  assertGreater(score, 0.55);
});

Deno.test("fallback logic honors strategy and low scores", () => {
  assertEquals(
    shouldFallbackToRendered({ renderStrategy: "always", spaSignals: [], rawScore: 0.9 }),
    true,
  );
  assertEquals(
    shouldFallbackToRendered({
      renderStrategy: "never",
      spaSignals: ["root-shell"],
      rawScore: 0.1,
    }),
    false,
  );
  assertEquals(
    shouldFallbackToRendered({
      renderStrategy: "auto",
      spaSignals: ["root-shell", "__NEXT_DATA__"],
      rawScore: 0.9,
    }),
    true,
  );
  assertEquals(
    shouldFallbackToRendered({ renderStrategy: "auto", spaSignals: [], rawScore: 0.4 }),
    true,
  );
});
