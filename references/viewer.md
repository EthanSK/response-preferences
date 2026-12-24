# Custom-viewer links and the live text viewer

Read the startup checks before sharing any custom-viewer link. The remaining sections describe this skill's Markdown/code viewer, its maintenance and file access.

## Check custom viewers before linking

Ethan wants the agent to check that a custom viewer is running whenever it shares a link, and get the viewer server up and running if it is not. The purpose is a usable link now: checking only the source file left a 3D-model link refusing connections. User-requested — 2026-11-02.

1. Identify the viewer that owns the URL and use its existing launch instructions or helper. The text viewer below, a project's 3D preview and the local video viewer may have different servers; one healthy viewer does not establish another's availability.
2. Check the exact destination and its intended content now, including when reusing an older link. A listener or HTTP success for an empty application shell is insufficient. Check the required model, media or document data too; use the intended browser and inspect the rendered content when scripts or assets determine whether the result is usable. For image galleries, scroll through every pair so lazy images are requested, require every image to finish with nonzero natural dimensions, and inspect the rendered previews. Distinguish pending images from failures: “zero failed” is not a pass while some remain unloaded. If a preview fails despite a valid file/HTTP response, recover and recheck it in the actual handoff page; do not call the gallery ready based on a separate direct-image tab. User-requested — 2026-12-07: “half the links to imgs are bprokes make sure its right every time”.
3. If it is down, start or resume that viewer's server yourself within the authorized task, preserving its existing content and access boundaries. Use its established service or a suitable detached process so it survives the command that launched it. Reuse a healthy server; do not kill an unrelated process to take its port, expose a private viewer publicly, or add a background monitor merely to keep checking it.
4. After startup, verify the exact URL and intended artifact again before linking. Keep the service running for the user's handoff. If startup or verification cannot be completed, state the concrete failure instead of presenting the unavailable link as ready.
5. Wait for the helper to return before drafting the link, even in a progress update. Match each outgoing destination character for character to the verified result, including any passage range. If the result is still pending, defer the linked explanation. Never draft a temporary document ID to replace later.

## Normal links read the original

Run `python3 <skill-dir>/scripts/create-viewer.py /absolute/document.md --line 45` and link the exact HTTP URL printed. Omit `--line` for the whole document. This uses one shared `index.html` application, not an HTML file generated for each document. Opening the same URL reads the current original file. The header shows the full path to the original file. Long paths wrap even when **Word wrap** is off. Skill metadata is expanded by default. Whole-file links select no passage; only an explicit `--line N`, `#LN` or Go action highlights a passage. A soft yellow background highlights the complete selected paragraph, list item, heading, quotation, code block or table. A thin yellow line spans that block in the existing gutter, with an eight-pixel gap before unindented content; nested content retains its indentation. The line never overlaps text or widens the gutter. The code editor marks its target with the same yellow tint and its existing line-number gutter in both themes. User-requested — 2026-10-17.

For a code block, pass `--line 65 --end-line 85`. The returned `#L65-L85` link highlights every source line in that inclusive range, with the same yellow background and gutter. Use the real block's bounds when linking code you explain. Range highlights survive mode changes and clean live-file refreshes; Go still selects a single line. Markdown previews keep their existing semantic-block selection. User-requested — 2026-10-18.

The original Markdown/code file is the sole editable document. Clean views check for external changes every 1.5 seconds while visible, and when focused. Unsaved edits remain intact if the disk changes. Save writes the original, preserving BOM/newlines/permissions, and rejects stale revisions. Reload file explicitly discards a draft only after confirmation; Download copy preserves a separate user-requested export.

Preview/Edit/Split, syntax colours, line jumps, search/replace, undo, table resizing and saved Codex appearance reuse existing components. Markdown Preview renders the explicit LaTeX delimiters `\(...\)`, `\[...\]` and `$$...$$` with bundled KaTeX and offline fonts. Edit and Download preserve the source syntax, and LaTeX inside code remains literal. Local referenced text/image files present during registration receive scoped links; new references need another helper invocation. This does not recursively grant a document tree.

For a report that should be understandable at a glance, use short coloured status words plus ordinary text labels, a compact scan table and linked details for long filenames/evidence. KaTeX already supports the colour and underline patterns from the skill. The viewer keeps the standard status palette readable in light mode and uses quiet alternating table rows to help follow a row; it does not invent statuses or colour a report automatically. Check both desktop and narrow layouts. Registered local raster pictures can also be opened from ordinary evidence links, as well as embedded previews; unregistered files remain unavailable.

## Code themes

**Settings** in the top toolbar saves appearance and code theme in local browser storage. Automatic appearance follows the registered Codex mode or the system. Automatic code colours follow that light or dark appearance. Select a particular VS Code theme to hold it fixed or choose **Original viewer colours** to use the previous highlighting. The live viewer and public site have separate storage. If storage is unavailable, a change lasts for this tab only.

The viewer uses VS Code’s ordered TextMate rules and Shiki’s offline grammars. It treats both `.json` and `.jsonc` as JSON with comments. The viewer does not run a project language server, extension-specific rules or custom user overrides. These can affect colours in VS Code, particularly TypeScript symbols. Very long lines and unusually large Markdown examples can appear as plain text.

`src/vscode-themes.json` is generated from Microsoft's pinned [VS Code source](https://github.com/microsoft/vscode/tree/main/extensions/theme-defaults). To refresh, update the revision in `scripts/update-vscode-themes.mjs`, run it with Node, then run `npm run check`. Ordinary builds use the checked-in data offline. Check real editor and preview colours, line links, switching with an unsaved edit, undo and reopening in another tab.

## Local file service

`scripts/live-viewer.py` provides the shared app and read/save API at `127.0.0.1:59343`. Python 3.9+ on macOS/Linux is sufficient; the app bundle is included. There are no external uploads, remote scripts or analytics. macOS installs the user LaunchAgent `com.ethansk.codex-live-viewer`; other supported POSIX systems start a detached process. An updated server is restarted by the next helper invocation on macOS. No administrator permission is required.

Link creation serializes server startup and rechecks a slow health response before restarting anything. A cold start has a bounded 20-second readiness window. A recovered read, including an unchanged-file response, clears its stale connection error without replacing a newer user-action status.

Registrations live under `$CODEX_HOME/state/live-viewer/` (default `~/.codex/state/live-viewer/`), outside the published skill. Random document capabilities map to explicitly registered canonical paths. The browser cannot register a new arbitrary path. Host/origin checks, save headers, no-store responses and no-referrer policy protect the API. Capability URLs grant local read/write access to their registered file: keep them local and private. Requests and document contents are not logged. Missing files/services produce errors, not embedded stale fallback content.

Atomic replacement and revision checks reject observed concurrent edits. Like ordinary editors, the service cannot provide a filesystem-wide compare-and-swap against another app that ignores locks in the tiny interval before rename; coordinate truly simultaneous writers. Files are UTF-8 text up to 5 MB. Registered PNG/JPEG/GIF/WebP images are limited to 20 MB each. HTML/script execution and remote images remain blocked.

Browsers restrict scripts reading `file://` documents, including neighbouring files in the same directory. A browser file picker is an alternative with a user gesture/permission; the local service supports direct file links without a picker each time. Never weaken browser security flags to work around this boundary.

To stop the macOS service: `launchctl bootout gui/$(id -u)/com.ethansk.codex-live-viewer`. Remove its matching file in `~/Library/LaunchAgents/` to uninstall autostart. Registered source files are untouched. The next normal helper invocation reinstalls the service.

## Explicit snapshots and public examples

Use `--snapshot` for a requested frozen offline artifact. `--output new.html` or `--public --output new.html` also select explicit export. Public mode omits local links/images/appearance; it does not redact source text. Only export already-public or synthetic content to the public repository. Existing old snapshot links remain frozen historical exports; new normal links use the live viewer.

The live toolbar's **Reveal in Finder** selects the registered original on macOS. Agent Flow prompt links show the ordered timeline from the saved Markdown archive and offer a read-only source view of that same file. The prompt reader can resolve those links directly from disk.

The public website's demo is synthetic and browser-only; it is not connected to a visitor's local service. Pick a file there to use supported browser saving, or download a copy. Public demos are reproducibly rebuilt from their named canonical example files by the build command. They are not additional editable skill sources.

## Installation ownership

For a developer-owned local install, keep one project checkout as the editable source and make the skill installation path a directory symlink to it. Preserve and reconcile existing local edits before replacing a separate installation. Other users can install the published package normally; build artifacts are derived, never edited independently. Private state/configuration stays outside the shared source.

## Maintain and verify

The **Word wrap** toolbar button starts on and controls the editor and preformatted preview text for the current tab. Wrapping is visual, so saving and line links still use the original source lines.
`npm run check` rebuilds the shared app and public examples, then runs tests. Validate the skill, source-line mapping, hostile Markdown, live read/save, stale writes, clean refresh and preserved drafts. Manually test the installed runtime and inspect actual screenshots. Builds do not prove visual correctness. Do not bypass browser automation restrictions.
