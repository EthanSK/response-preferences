# A passage worth finding

This is a sample document. Edit it, switch to Preview, or try Split view.

## Jump straight to the point

- Read the first item.
- Read this item next.
  - This nested item has its own source line.

The highlighted passage stays visible after the animation finishes.

## Edit the source

```typescript
type Result = { ok: boolean; message: string };

export function describe(result: Result): string {
  return result.ok ? "All checks passed" : result.message;
}
```

Try **Settings** → **Code theme**. Compare the TypeScript above with this JSON example. The number in the comment stays part of the comment.

```jsonc
{
  // Show the latest 12 entries
  "limit": 12,
  "order": "descending"
}
```

## Keep your changes

Use **Download copy** to export the edited source. A generated page does not change its original file.

Use **Open file** to read another Markdown or code file from disk. In browsers with file-saving support, **Save** writes to the file you explicitly picked.

## Compare details

| View | Use it for |
| --- | --- |
| Preview | Read formatted Markdown |
| Edit | Change the source |
| Split | Read and edit together |

Choose **Split** to watch your edits appear in the preview.

> Files stay in your browser. This viewer does not upload them.

## Keep symbols visible

Preview renders these explicit LaTeX expressions with bundled KaTeX. Edit and fenced code keep their original source:

```latex
\(\underline{\textsf{10\% cheaper than Balanced}}\)

\(\underline{\textsf{about 20\% lower compute-plus-transfer cost}}\)

\(\textsf{\color{#67e8f9}The price is \$99.95, down 10\%.}\)

\(\underline{\textsf{C\# and sample\_tool}}\); \(\textsf{A \& B, \{name\}, \textasciitilde{}, \textasciicircum{}, \textbackslash{}}\).
```

Ordinary Markdown keeps 10% and $500 unchanged. In a supporting renderer, the backslashes tell LaTeX to display literal symbols without displaying those escape backslashes.

## Scan important details

This fictional status table uses words as well as colour. Long evidence and filenames belong after the scan view.

| Item | Status | What it means |
| --- | --- | --- |
| Main page | \(\textsf{\color{#67e8f9}Update}\) | Image swap |
| Account access | \(\textsf{\color{#fb923c}Check}\) | Not verified |
| Source file | \(\textsf{\color{#22c55e}Saved}\) | Confirmed |

**The file is saved.** Check account access before uploading it.

Read the status words alone: \(\underline{\textsf{Update}}\), \(\underline{\textsf{Check}}\), \(\underline{\textsf{Saved}}\). They keep the distinction clear without relying on colour.
