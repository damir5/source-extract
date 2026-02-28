import { JSDOM } from "npm:jsdom";
import { Readability } from "npm:@mozilla/readability";
import TurndownService from "npm:turndown";
import { join } from "@std/path";
import { ExtractedDocument } from "./types.ts";

export async function extractRendered(source: string, outDir: string): Promise<{
  document: ExtractedDocument;
  renderedHtmlPath: string;
}> {
  const { chromium } = await import("npm:playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36",
    });
    await page.goto(source, { waitUntil: "networkidle", timeout: 45_000 });
    await page.waitForTimeout(1500);
    const renderedHtml = await page.content();
    const renderedHtmlPath = join(outDir, "rendered.html");
    await Deno.writeTextFile(renderedHtmlPath, renderedHtml);

    const dom = new JSDOM(renderedHtml, { url: source });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();
    if (!article?.content || !article.textContent?.trim()) {
      throw new Error("Readability could not parse rendered DOM");
    }

    const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
    const markdown = turndown.turndown(article.content).trim();
    const title = article.title?.trim() || dom.window.document.title || "Untitled";

    return {
      renderedHtmlPath,
      document: {
        title,
        author: null,
        publishedAt: null,
        markdown,
        text: article.textContent.trim(),
        articleHtml: article.content,
      },
    };
  } finally {
    await browser.close();
  }
}
