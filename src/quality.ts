import { ExtractedDocument } from "./types.ts";

export function scoreDocument(document: ExtractedDocument): number {
  const textLength = document.text.trim().length;
  const paragraphCount = document.markdown
    .split(/\n\s*\n/)
    .filter((chunk) => chunk.trim().length > 40 && !chunk.trim().startsWith("#")).length;
  const linkCount = (document.markdown.match(/\]\((https?:\/\/|\/)/g) ?? []).length;
  const navTerms = ["sign in", "subscribe", "cookie", "privacy policy", "terms of service"];
  const lower = document.text.toLowerCase();
  const boilerplateHits = navTerms.filter((term) => lower.includes(term)).length;

  let score = 0;
  if (document.title.trim().length >= 6) score += 0.2;
  score += Math.min(textLength / 5000, 1) * 0.35;
  score += Math.min(paragraphCount / 8, 1) * 0.25;
  if (linkCount > 0 && linkCount < 60) score += 0.1;
  score -= Math.min(boilerplateHits * 0.08, 0.24);

  return Math.max(0, Math.min(1, Number(score.toFixed(3))));
}

export function shouldFallbackToRendered(params: {
  renderStrategy: "auto" | "always" | "never";
  spaSignals: string[];
  rawScore: number | null;
}): boolean {
  if (params.renderStrategy === "always") return true;
  if (params.renderStrategy === "never") return false;
  if (params.spaSignals.length >= 2) return true;
  return (params.rawScore ?? 0) < 0.55;
}
