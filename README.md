# source-extract

Robust article extraction with a two-stage local pipeline:

- raw HTML: `trafilatura`
- rendered fallback: `Playwright -> Readability -> Turndown`

## Usage

```bash
./source-extract extract --source https://example.com/post --out-dir ./out
./source-extract extract --source ./article.html --render never --format markdown
```

The command writes snapshots and extracted artifacts into `--out-dir` and prints JSON by default.

## Install

```bash
ln -sf "$(pwd)/source-extract" ~/.local/bin/source-extract
```

The wrapper resolves its real location, so it works both from this directory and through a symlink.
