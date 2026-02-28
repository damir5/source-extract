#!/usr/bin/env -S deno run -A

import { parseArgs } from "@std/cli/parse-args";
import { ensureDir } from "@std/fs/ensure-dir";
import { join, resolve } from "@std/path";
import { extractSource } from "./src/extract.ts";

function usage(): string {
  return [
    "source-extract - robust article extraction with rendered-page fallback",
    "",
    "Usage:",
    "  source-extract extract --source <url-or-file> [--out-dir <dir>] [--render auto|always|never] [--format json|markdown|text]",
    "",
    "Options:",
    "  --source   URL or local HTML/markdown/text file to extract (required)",
    "  --out-dir  Directory for snapshots and extracted artifacts",
    "  --render   Render strategy: auto (default), always, never",
    "  --format   Output format: json (default), markdown, text",
  ].join("\n");
}

export async function main(cliArgs = Deno.args) {
  const [command, ...argv] = cliArgs;
  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(usage());
    Deno.exit(0);
  }

  if (command !== "extract") {
    console.error(`Unknown command: ${command}`);
    console.error(usage());
    Deno.exit(1);
  }

  const args = parseArgs(argv, {
    string: ["source", "out-dir", "render", "format"],
    default: {
      render: "auto",
      format: "json",
    },
  });

  const source = args.source;
  if (typeof source !== "string" || !source.trim()) {
    console.error("--source is required");
    Deno.exit(1);
  }

  const render = args.render;
  if (!["auto", "always", "never"].includes(String(render))) {
    console.error("--render must be auto, always, or never");
    Deno.exit(1);
  }

  const format = args.format;
  if (!["json", "markdown", "text"].includes(String(format))) {
    console.error("--format must be json, markdown, or text");
    Deno.exit(1);
  }

  const slug = source
    .replace(/^https?:\/\//, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 80) || "source";
  const outDir = resolve(String(args["out-dir"] || join(Deno.cwd(), "out", slug)));
  await ensureDir(outDir);

  try {
    const result = await extractSource({
      source,
      outDir,
      renderStrategy: render as "auto" | "always" | "never",
    });

    if (format === "markdown") {
      console.log(result.markdown);
    } else if (format === "text") {
      console.log(result.text);
    } else {
      console.log(JSON.stringify(result.manifest, null, 2));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ status: "failed", error: message }, null, 2));
    Deno.exit(1);
  }
}

if (import.meta.main) {
  await main(Deno.args);
}
