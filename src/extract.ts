import { join } from "@std/path";
import { detectSpaSignals } from "./classify.ts";
import { scoreDocument, shouldFallbackToRendered } from "./quality.ts";
import { extractWithTrafilatura, fetchRawHtml } from "./raw_extract.ts";
import { ExtractionResult, ExtractSourceOptions, SourceCandidate } from "./types.ts";

export async function extractSource(options: ExtractSourceOptions): Promise<ExtractionResult> {
  const rawHtml = await fetchRawHtml(options.source);
  const rawHtmlPath = join(options.outDir, "raw.html");
  await Deno.writeTextFile(rawHtmlPath, rawHtml);

  const spaSignals = detectSpaSignals(rawHtml);
  let rawScore: number | null = null;
  const candidates: SourceCandidate[] = [];

  try {
    const rawDocument = await extractWithTrafilatura(
      options.source,
      options.outDir,
      rawHtmlPath,
    );
    rawScore = scoreDocument(rawDocument);
    candidates.push({
      mode: options.source.startsWith("http") ? "raw-trafilatura" : "local-file",
      document: rawDocument,
      score: rawScore,
      spaSignals,
      rawHtmlPath,
      renderedHtmlPath: null,
    });
  } catch (error) {
    await Deno.writeTextFile(
      join(options.outDir, "raw-error.log"),
      error instanceof Error ? error.stack ?? error.message : String(error),
    );
  }

  if (
    shouldFallbackToRendered({
      renderStrategy: options.renderStrategy,
      spaSignals,
      rawScore,
    }) && options.source.startsWith("http")
  ) {
    try {
      const { extractRendered } = await import("./rendered_extract.ts");
      const rendered = await extractRendered(options.source, options.outDir);
      candidates.push({
        mode: "rendered-readability",
        document: rendered.document,
        score: scoreDocument(rendered.document),
        spaSignals,
        rawHtmlPath,
        renderedHtmlPath: rendered.renderedHtmlPath,
      });
    } catch (error) {
      await Deno.writeTextFile(
        join(options.outDir, "render-error.log"),
        error instanceof Error ? error.stack ?? error.message : String(error),
      );
    }
  }

  if (candidates.length === 0) {
    throw new Error("No extraction candidate succeeded");
  }

  const winner = [...candidates].sort((a, b) => b.score - a.score)[0];
  if (winner.score < 0.2) {
    throw new Error("Extraction quality too low after fallback attempts");
  }

  const markdownPath = join(options.outDir, "article.md");
  const textPath = join(options.outDir, "article.txt");
  const articleHtmlPath = join(options.outDir, "article.html");
  await Deno.writeTextFile(markdownPath, winner.document.markdown + "\n");
  await Deno.writeTextFile(textPath, winner.document.text + "\n");
  await Deno.writeTextFile(articleHtmlPath, winner.document.articleHtml + "\n");

  return {
    markdown: winner.document.markdown,
    text: winner.document.text,
    manifest: {
      status: "ok",
      source: options.source,
      mode: winner.mode,
      title: winner.document.title,
      author: winner.document.author,
      publishedAt: winner.document.publishedAt,
      markdownPath,
      textPath,
      articleHtmlPath,
      rawHtmlPath: winner.rawHtmlPath,
      renderedHtmlPath: winner.renderedHtmlPath,
      score: winner.score,
      textLength: winner.document.text.length,
      diagnostics: {
        spaSignals,
        rawScore,
        renderedScore:
          candidates.find((candidate) => candidate.mode === "rendered-readability")?.score ??
            null,
      },
    },
  };
}
