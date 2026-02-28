export function detectSpaSignals(html: string): string[] {
  const signals: string[] = [];
  const lower = html.toLowerCase();

  if (lower.includes('id="__next"') || lower.includes("id='__next'")) {
    signals.push("__next");
  }
  if (lower.includes('id="root"') || lower.includes("id='root'")) {
    signals.push("root-shell");
  }
  if (lower.includes("__next_data__")) {
    signals.push("__NEXT_DATA__");
  }
  if (lower.includes("data-reactroot")) {
    signals.push("react-root");
  }
  if (lower.includes('type="module"') || lower.includes("type='module'")) {
    signals.push("module-scripts");
  }

  const text = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(
    /<style[\s\S]*?<\/style>/gi,
    "",
  )
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const scriptCount = (html.match(/<script\b/gi) ?? []).length;
  const paragraphCount = (html.match(/<p\b/gi) ?? []).length;

  if (scriptCount >= 8 && text.length < 1200) {
    signals.push("script-heavy-low-text");
  }
  if (paragraphCount < 3 && text.length < 900) {
    signals.push("low-paragraph-density");
  }

  return Array.from(new Set(signals));
}
