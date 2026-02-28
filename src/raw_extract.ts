import { join } from "@std/path";
import { ExtractedDocument } from "./types.ts";

interface TrafilaturaResult {
  title: string | null;
  author: string | null;
  publishedAt: string | null;
  text: string;
  markdown: string;
}

export async function fetchRawHtml(source: string): Promise<string> {
  if (!source.startsWith("http://") && !source.startsWith("https://")) {
    return await Deno.readTextFile(source);
  }

  const response = await fetch(source, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36",
      "accept":
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${source}: ${response.status} ${response.statusText}`);
  }
  return await response.text();
}

export async function extractWithTrafilatura(
  source: string,
  outDir: string,
  rawHtmlPath: string,
): Promise<ExtractedDocument> {
  const helperPath = join(outDir, ".trafilatura-result.json");
  const helperExec = new URL("../scripts/trafilatura-extract", import.meta.url).pathname;
  const command = new Deno.Command(helperExec, {
    args: [
      "--input-html",
      rawHtmlPath,
      "--source-url",
      source,
      "--output-json",
      helperPath,
    ],
    stdout: "piped",
    stderr: "piped",
  });
  const result = await command.output();
  if (!result.success) {
    const stderr = new TextDecoder().decode(result.stderr).trim();
    throw new Error(`trafilatura extraction failed: ${stderr}`);
  }

  const parsed = JSON.parse(await Deno.readTextFile(helperPath)) as TrafilaturaResult;
  return {
    title: parsed.title?.trim() || deriveTitle(source),
    author: parsed.author ?? null,
    publishedAt: parsed.publishedAt ?? null,
    markdown: parsed.markdown.trim(),
    text: parsed.text.trim(),
    articleHtml: markdownToHtml(parsed.markdown.trim()),
  };
}

function deriveTitle(source: string): string {
  return source.split("/").filter(Boolean).at(-1)?.replace(/[-_]+/g, " ") || "Untitled";
}

function markdownToHtml(markdown: string): string {
  return markdown
    .split(/\n{2,}/)
    .map((chunk) => `<p>${escapeHtml(chunk).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
