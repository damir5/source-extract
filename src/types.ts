export interface ExtractionDiagnostics {
  spaSignals: string[];
  rawScore: number | null;
  renderedScore: number | null;
}

export interface ExtractionManifest {
  status: "ok";
  source: string;
  mode: "raw-trafilatura" | "rendered-readability" | "local-file";
  title: string;
  author: string | null;
  publishedAt: string | null;
  markdownPath: string;
  textPath: string;
  articleHtmlPath: string;
  rawHtmlPath: string | null;
  renderedHtmlPath: string | null;
  score: number;
  textLength: number;
  diagnostics: ExtractionDiagnostics;
}

export interface ExtractionResult {
  manifest: ExtractionManifest;
  markdown: string;
  text: string;
}

export interface ExtractedDocument {
  title: string;
  author: string | null;
  publishedAt: string | null;
  markdown: string;
  text: string;
  articleHtml: string;
}

export interface ExtractSourceOptions {
  source: string;
  outDir: string;
  renderStrategy: "auto" | "always" | "never";
}

export interface SourceCandidate {
  mode: "raw-trafilatura" | "rendered-readability" | "local-file";
  document: ExtractedDocument;
  score: number;
  spaSignals: string[];
  rawHtmlPath: string | null;
  renderedHtmlPath: string | null;
}
