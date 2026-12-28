# Verified project lessons

## Preserve the Agent Flow prompt disclosures — 2026-11-18

Use a compact inline Details disclosure for capture metadata. Display archived interpretation guidance and response preferences in their own fold-outs below the timeline, from the same Markdown archive that Source and the agent read. A guide's sample XML belongs to the guide body. Verified both controls by opening them in the live Chrome viewer.

## Separate viewer startup from file loading — 2026-12-28

Self-improved — The white Agent Flow launcher can wait for the shared page before its file retry code starts. Compare the browser's first navigation with a simultaneous direct health check. The same page took roughly four times as long at background priority in a paired macOS test. A later fast response alone cannot explain a previous timeout. Check the loaded launchd job as well as the plist after a settings change. A kickstart alone keeps the old job definition. Wait for the old job to finish unloading before bootstrap. Without that, the replacement can fail with an input/output error.

## Wrap long viewer lines by default — 2026-11-13

Plain-text files open in Edit, which uses CodeMirror. Preview renders the same source in a preformatted block. Enable CodeMirror line wrapping and use `pre-wrap` with `overflow-wrap: anywhere` for preview blocks. Both preserve the original newlines and indentation, including when a long path must break within a word. User-requested default.

## Bound the read, not only the preceding file-size check — Self-improved — 2026-11-06

A file can grow between stat and read_bytes. Checking its size first and rejecting oversized bytes afterward still allows an unbounded allocation. Both live and snapshot viewer reads now share read_bounded, which requests at most the permitted bytes plus one before rejecting oversize content. Snapshot image accounting also checks actual bytes against the remaining total image budget. A simulated growing file verifies the read size without allocating a large fixture. This fixes a separate viewer weakness; it does not establish that the viewer caused the Mac's geometry-review memory exhaustion.

## LaTeX selection and wrapping limits

Ethan verified continuous selection inside one outer `\textsf` expression with a nested coloured span. A later whole-paragraph expression visibly overflowed. A subsequent single-expression trial containing both an underline and an emoji did not give Ethan the desired whole-line triple-click selection; that trial does not isolate which element caused the selection behavior. Do not claim that underlined LaTeX fixes triple-click or that selection crosses expression boundaries. Cap each unbreakable expression at 64 approximate visible characters and leave ordinary spaces between expressions for wrapping. Links, code and paths remain outside when unsafe in KaTeX. User-verified behavior — 2026-09-18 and 2026-09-19.

## Treat broken closing delimiters as syntax failures, not colour failures

A live Codex reply emitted `}}\\):` where the valid underline ends `}}\):`. The opening `\(` was present, but the extra backslash escaped the closing delimiter, so Codex displayed the inner underline command as raw red text. The validator must reject both unmatched delimiters and response-formatting commands written outside explicit math delimiters. A narrow completion-hook syntax check can enforce this independently of the optional broad response-style guard.

## Standalone bundling

Use replacement functions when injecting bundled JavaScript into the HTML shell. JavaScript `String.replace` replacement strings interpret `$&`, `$\`` and `$'`; dependency code can contain them. Passing the bundle as a replacement string duplicated HTML fragments and prevented the editor from starting. `scripts/build.mjs` uses literal-returning replacement functions. `tests/editor.test.mjs` boots the actual built template, and the static-site validator checks duplicate IDs.

## Passage mapping

Use markdown-it token source maps, not substring searches. Repeated list entries and nested lists need distinct source locations. Select the smallest mapped passage covering the requested line. Keep frontmatter line numbers intact when presenting it as a compact details block. The cases are covered by `tests/markdown.test.mjs`.

## Editing and saving

CodeMirror's Markdown language needs a `codeLanguages` resolver to colour fenced languages in the source editor. Language-specific support for standalone files alone does not cover fences.

Keep the saved baseline separate from the current editor revision during asynchronous writes. Check the picked file against its previous raw contents before creating a writer, and abort failed writes. Conflict and failure cases are covered by `tests/files.test.mjs`. A browser download is an exported copy, not a saved source; keep the unsaved indicator until a real write or undo restores the baseline.

## Viewer chrome and theming

Define the CodeMirror `HighlightStyle` with class names rather than inline colours so `viewer.css` can theme editor tokens and highlight.js fences from the same light/dark variables; inline colours cannot follow a runtime theme toggle. The compact shell is a fixed-height column (header, workspace, status bar) where each pane scrolls on its own, so passage centring depends on the preview's bottom padding and `scrollPastEnd()` rather than document scrolling. `tests/editor.test.mjs` boots the built template and covers accessible action names, the system-preference theme start, save tooltip state and status messages; visual placement still needs screenshot inspection.

## Public and private artifacts

The generated HTML includes source text and embedded images. Keep real message context and private viewers outside this repository. Public demos use synthetic text. Validate source round-tripping and script-termination escaping in `tests/test_generator.py`.

## Verification boundaries

User-clicked local HTML and automated local-file access can have different permissions. A tool restriction does not prove the user's link fails. Test public demos through the permitted browser surface; never work around a denied local URL. DOM tests verify behavior but do not establish visual correctness. Inspect actual screenshots for layout and highlight placement.

Use versioned public asset/demo links after updates, then compare live bytes against the commit. Browser extensions can emit errors on sandboxed iframe pages; attribute errors by their source URL before treating them as project failures.

## Search controls

CodeMirror search commits its query on keyup/change; a browser automation fill that only emits input does not exercise normal typing. Verify with real keyboard events. Its stock light button background needs an explicit dark-theme override so labels remain readable. Live keyboard testing confirmed five matches for the sample query.

## Conversation demo panels

Closing a details pane must restore focus to its opener. On small screens the pane covers the conversation, so make the background inert until dismissal. Reopening the same document must preserve its iframe; replacing it needs an explicit reminder to download edits first. These cases are covered by `tests/site.test.mjs`.

## Notification wording and fit

User correction — 2026-10-02: notification titles always use the exact current chat name, including its emoji. This supersedes the earlier condensed-question title rule; resolve identity in the sender so older agent instructions cannot override it. Put the status icon with the answer below. Visible macOS text capacity depends on glyph width and available layout, not just character count. Keep the native integration's measured limits separate from public skill wording and push-payload byte limits. The native sender is a separate installation; this repository documents its behavior without bundling it.

## Reply-format regression checks

A saved formatting rule can remain intact while an assistant reply omits it. Validate the actual draft as well as the instructions. The reply-checker tests include the observed plain skill announcement and require magenta serif plus an adjacent existing link. Website tests check CSS variables as well as computed declarations because JSDOM leaves `var(...)` unresolved. Public-demo tests compare embedded source text with current Markdown so updating SKILL.md without regenerating its viewer fails CI. Semantic choice and actual Codex rendering remain separate manual checks.

Nested underline braces inside coloured LaTeX must not bypass palette, font or adjacent-link checks. The old flat-text colour matcher skipped these spans entirely; `tests/test_reply.py` now checks invalid colours/fonts and missing magenta links with nested underlines. This remains a structural check, not a TeX parser or a semantic underline selector.

Reply phase determines marker size, except that a ⮑ direct answer stays enlarged in commentary too (user request — 2026-10-04): plain commentary markers must pass through the same vocabulary, position, direct-answer and skill-link checks as enlarged final markers. Treating plain commentary as exempt would lose those checks; `tests/test_reply.py` covers both forms and their different caret sizes. The website uses the enclosing assistant message’s `final` class so all working markers, including skill announcements, inherit prose size together.

## Guide controls and responsive state

The macOS traffic lights control only the example window and retain its DOM when closed or minimised, so restoring preserves draft text and the editor. Keep a visible restore route and return focus to the initiating control. Installation prompts copy their visible text; failed clipboard access selects that text for manual copying.

The desktop details card needs a media-query listener to close when moving to a compact viewport, and it closes after a compact-layout navigation choice. CSS alone can otherwise leave the card covering the conversation. Chrome desktop and 390-pixel checks reproduced and verified this transition; `tests/site.test.mjs` covers the state changes.

Copy buttons need explicit foreground and background styles at the same specificity: the general `.copy-row button` rule previously overrode the primary background while leaving its dark text. The installation-button computed-style check preserves the readable pair.

## Inline prose overflow

A long single coloured `\textsf` expression with nested underlines was visibly clipped in Codex desktop 26.901.51231 (8109). The bundled `.katex .base` uses `white-space: nowrap` and inline-block layout. A synthetic reproduction using that client's KaTeX JS/CSS measured 1069px of content in 700px and 316px paragraphs; a short complete coloured statement plus ordinary supporting prose fit both widths. This is an authoring workaround, not an app-renderer fix. The public website uses HTML/CSS and cannot establish native rendering.

The 115-character selection example proved continuous selection but later visibly overflowed. The draft checker now rejects selectable prose chunks above 64 approximate visible characters, including nested underlines and topic labels. It does not measure glyph widths. Literal quotes, code examples and mathematical expressions without prose text commands remain outside this rule.

## Personal desktop wrapper

The desktop menu must reserve the measured widths of the app menus, system controls and clock before choosing visible app icons. A fixed viewport estimate overlapped the clock at 390 pixels; the measured layout was verified in Chrome at mobile and desktop widths. Keep hidden apps reachable through the searchable directory. Escape in that modal must stop propagation so it does not also close an underlying guide pane, and dismissal must restore focus without leaving a stale tooltip.

## Marker explanations without layout shifts

Opening the full details pane for a small marker explanation squeezed the chat header and wrapped the title and Install button. Marker explanations now use a compact anchored popover; full document views keep the pane. Size header controls against the chat container, not only the browser viewport, and keep the sidebar width stable when a pane opens. Chrome desktop and phone checks verified warning clicks, Escape focus restoration and the editor header. Reposition popovers on scroll and resize rather than dismissing them during focus-driven scrolling or viewport capture.

## Long-session style reliability

A large skill read can be truncated even when the invocation succeeds. Keep the always-read core compact, retrieve missing output, and refresh after compaction or a correction. Preserve full preferences in a directly linked reference. A completion guard catches structural omissions when the author skips its draft check, but Stop runs after text is shown and supports only a bounded continuation, not removal of streamed text.

Combine style and notification repair into one bound. After it is exhausted, cosmetic errors must not suppress an otherwise valid completion alert. Internal subagent results need an explicit user-facing classification before style enforcement; event delivery eligibility alone is insufficient. Exact plain-text/YAML requests need an exception bound to the original task and final reply because the guard cannot infer user instructions from answer text. Tests exercise these boundaries; semantic emphasis and native rendering remain separate.

## Literal percentages in styled prose

KaTeX 0.16.22 rejects an underlined text expression containing a bare percent sign because it starts a TeX comment and consumes closing syntax. Escaping the percent sign renders successfully. The previous structural checker returned no errors for this failure. Reject unescaped percent signs inside inline math, counting backslash parity, while preserving ordinary Markdown, quoted evidence, URLs and code examples. The automatic completion guard imports the same checker and must catch the failure too. This adds a specific regression check, not a full TeX parser.


## Everyday percentages and hidden delimiters

On 2026-09-24 a Codex reply emitted `\(\underline{\textsf{not 100% sure}}\)`. Codex showed `\underline{\textsf{not 100% sure}}` in red without the surrounding delimiters, and two follow-up diagnoses wrongly blamed missing delimiters. The raw session JSONL showed both delimiters were present; the bare `%` alone broke the expression. The existing percentage rule was framed around technical names, so an everyday phrase slipped through. The rule is now a bold hard rule beside the copyable patterns and part of the pre-send recheck, with rewording preferred over escaping. When diagnosing red raw text, read the emitted text in the session log rather than inferring from the rendered screenshot.

## Literal underscores in text wrappers

KaTeX 0.16.22 renders `\underline{\textsf{sample_tool instructions}}` as a red error because `_` is a math subscript operator, invalid in text mode. Escaping it as `\_` succeeds. The percentage guard and freshly read rules did not catch this separate character: the original exact draft still passed. Check literal underscores in text-mode arguments, including nested underlines, while allowing escaped underscores, ordinary code/quotes/URLs and real math subscripts such as `x_i\text{ items}`. Prefer identifiers in ordinary inline code, with readable scanning cues around them. This is a specific authoring guard, not a complete TeX parser.

## Validate with the renderer, not successive character checks

A draft with literal `C#` inside `\textsf` passed the checker despite KaTeX rejecting it. Earlier percent and underscore checks covered examples, not TeX grammar. The shared checker now uses bundled KaTeX to validate expressions and explicitly checks delimiters; braces and unsupported commands need no separate incident-specific patch. Tests must include accepted real math as well as literal prose, Markdown evidence exclusions, failed runtime discovery and unavailable/invalid helper output. A former fixture claimed `\ensuremath` was supported; the renderer disproved that assumption.

A passing parser still cannot establish viewport fit, font appearance or model obedience. Explicit drafts cover commentary only when agents run them; a completion hook runs after a final is visible. Treat renderer unavailability as a failed check, and use a prose fallback rather than claiming a skipped renderer passed.

## Validate the emitted reply and confirm the repair separately

A valid checked draft was emitted with one extra closing brace in each of two About expressions. The installed KaTeX checker rejected both errors in the stored final, and the installed adapter recorded `style_repair_required`; the available task history nevertheless ended without a correction. This distinguishes draft-to-final mutation from validator coverage and continuation delivery. A repair-request receipt alone is not proof of a visible repair. The former sanitized guard test covered the validator response, but did not simulate or prove desktop continuation delivery. The unused guard and exemption helpers were removed on 2026-09-22 at Ethan's request for simpler authoring instead of repair enforcement.

## Keep hand-written reply syntax simpler than the diagnostic

A bounded sweep of recent stored replies and a fresh Claude Opus review found repeated red raw commands when hand-authored colour and underline groups ended together. In one reply, expressions with ordinary text after a nested group rendered while an expression ending immediately after that group lacked an outer closing brace. The checker caught the malformed expression when run later, but requiring it before every message did not address agents omitting that step. Keep ordinary prose in Markdown and use short, complete underline or colour expressions without an additional wrapper around the surrounding sentence. A colour switch inside `\textsf` makes the hand-written colour form end consistently with `}\)`. The short underline's *inner* `\textsf` remains valid, as the later finding below confirms. Generated rainbow quotes are a distinct fixed exception. The optional checker remains useful for diagnostics and repository tests; do not turn it into a per-message dependency. User-requested simplification — 2026-09-22; clarified 2026-09-23. The patterns passed KaTeX rendering and dedicated reply tests.

## Final-only About reminders

The About reminder is required only in final replies. Commentary must omit it while retaining its other formatting rules. Keep the phase-aware draft check and public working examples aligned; quoted prior reminders and code examples remain literal. Covered by the reply checker and website message-phase tests.

## Rainbow question rendering

The reply checker intentionally skips blockquoted evidence, so a passing whole-reply check does not validate newly authored rainbow wrappers inside a quote. The quote helper calls the bundled renderer on its expressions directly; tests preserve words, escape literal punctuation and HTML, and keep long tokens out of unbreakable math boxes. Reuse the same chunker for public HTML examples. This does not change historical evidence exclusions or introduce a completion hook.

Ethan's screenshot showed a rainbow question on two lines even though each generated LaTeX expression was under the 64-character guardrail. That bound protects individual unbreakable boxes; it does not bound the complete reminder. Keep the live question excerpt at 40 visible characters or fewer, shorter in a narrow pane, and reject longer CLI batches before reserving colour offsets. Do not force a long expression onto one line because a narrow pane would clip it. User correction — 2026-09-23.

Ethan wanted rainbow text that moves to different next colours instead of repeating one 24-colour cycle. He rejected speed waves and a reversed whole rainbow, and confirmed a preview with six words per blend. That preview averaged sRGB values between distant colours, which produced grey midpoints such as `#b5b5b5`. A blend that keeps the palette's brightness must travel around the hue wheel, so variety comes from destinations and direction. With equal forward and backward steps, 87% of turn-backs landed within 30° of the colour two blends earlier. Longer forward steps (`TURN = 43`, nudge 0–12 ticks) cut that to 39%, with the same 7–23° per word and 15° average. Use integer half-up rounding: Python's `round()` turns 146.5 into 146, but the palette's `#fa9370` needs 147. Agent Flow's `AuthoredTextRainbow.swift` copies the old palette and also reserves from `state/response-preferences/rainbow-next-index.txt`, writing it back modulo 24. The growing word position therefore lives in `rainbow-next-word.txt`. Verified 2026-11-15.

After the one-line rainbow update, the final reply used only one underlined clue across several substantive sentences despite the existing preference for one clue per sentence. The rule had not been removed, but `Prefer` allowed an agent to treat the density as optional. State the per-sentence behavior directly for working and final prose, retaining the exception for a self-contained coloured sentence and the ban on mechanical whole-sentence underlining. User correction — 2026-09-23.

## Restore valid short sans-serif underlines

In the live **Compare Zap and Deliveroo** task, all 13 assistant-authored expressions with ordinary words after the inner underline had balanced braces; all three expressions where that underline was the final content omitted the outer `\textsf` closing brace. The repository already had tests proving properly closed combined forms render. A direct KaTeX check also rendered both `\underline{\textsf{still pending}}` and `\textsf{\underline{still pending}}` with the sans-serif class and spaces intact, while either form without its final brace failed. The prior blanket ban on combining the commands removed a working part of Ethan's preferred look and overstated the cause. A later change mistakenly removed `\textsf` from the short underlined cue; Ethan clarified that he meant the *additional paragraph-wide grouping wrapper*. Keep `\(\underline{\textsf{clue with spaces}}\)` as the canonical cue, and keep ordinary prose outside the math box. Leave selected colour/About statements in their own short expressions. Do not promise whole-line triple-click selection from an underline or add an outer grouping wrapper to chase it. The optional diagnostic remains optional; do not add an automatic repair turn or per-message checker. User clarification and verified rendering — 2026-09-23.

## Check links in the rendered demo footer

The public page's `window.js` replaces the static `.composer-note` footer during startup. A link added only to `docs/index.html` passed source checks but did not appear in the live page. For navigation links that must remain visible, put them in the footer built by `window.js`, then inspect the live DOM and click the link after deployment. The static footer can still carry the link for the JavaScript-disabled fallback. Verified while connecting Ethan's setup on 2026-09-24.


## Match local Codex appearance without exporting configuration

Local viewer generation reads only validated appearance values from Codex config: mode, surface, ink, accent, contrast, fonts and supported code-theme IDs. Include that small appearance payload in the cache fingerprint so changing the saved theme produces a fresh snapshot. Public generation must omit the payload entirely. Never embed the config body or unrelated fields. The reader stays compatible with the package's Python 3.9 minimum and resets its section at every table heading.

The verified Linear Dark seed uses surface `#0f0f11`, ink `#e3e4e6`, accent `#606acc`, UI font Inter and code surface `#17181d`. Embed the licensed font in the standalone HTML so font-family alone does not silently fall back offline. Keep the code editor and Markdown code fences on that code surface; the chrome surface is separate. A light/dark toggle must clear old palette overrides before applying the next seed, and manual selection stops following system changes for that page.

Generator whitelist/privacy and fingerprint tests, editor theme-switch tests, and actual Chrome preview/edit/split checks verified this behavior. The narrow 560-pixel panel, search, undo and line jump were also inspected visually. Existing generated snapshots keep their original template and appearance; installing a new template affects fresh links.

## Distinguish colour declaration endings from underline endings

A fully delimited coloured percentage with an extra closing brace failed in an emitted table despite a complete recent skill read containing the correct colour pattern and symbol lookup. The existing checker rejected the exact cell; removing only the extra brace passed and preserved `100%`. `\color{#67e8f9}` closes its own argument immediately, leaving only the text group open at the end of the value, whereas an underline has two groups still open. Keep a complete compact-value recipe beside that explanation rather than adding a symbol restriction or another parser rule. The source trace proves the available instructions and absence of a logged draft check, not why the model missed the ending. The checker stays optional, and no repair continuation is introduced. Renderer and complete-table regression coverage are documented in `references/verification.md`, “Colour declaration and closing braces”.

## One live file source, one installed source owner — 2026-10-17

Embedding Markdown in per-document HTML made old links depend on manual regeneration. Normal `create-viewer.py` links now use the shared loopback app and original file; explicit exports remain snapshots. Verify same-link freshness, original-file saves, preserved drafts and stale-write rejection, not just page generation. Browser file origins remain restricted even for neighbouring files; do not weaken browser flags. Keep registration outside the public source and never log capability URLs or document contents.

Separate editable project/install folders drifted after a locally applied response-rule clarification. Reconcile verified local changes before consolidating ownership. The initial repair used an installation symlink; Ethan subsequently chose the repository itself directly inside the skills directory, without a Projects copy or symlink. Archived prior installations are recovery material, not another active owner.

Moving a canonical checkout also moves its Git common directory. Repair linked worktrees, update registered viewer paths while preserving their tokens, and restart the file service from its new path. Rebind any ledger server inside the moved checkout to its new canonical path while preserving its existing link. Verify old links against the original files after migration, not just that the new folder exists. User-requested direct repositories and verified migration — 2026-10-17.

## Skill metadata and whole-file navigation — 2026-10-17

Ethan requested metadata expanded by default. It is ordinary frontmatter rendered by the shared Markdown/code engine, not a separate skill viewer. Defaulting every whole-file URL to `#L1` selected the metadata and made the navigation colour look like a warning. Keep whole-file links without a selected passage; preserve explicit line-1 jumps and source-line mapping. User-requested.

## Superseded: keep navigation highlights within the viewer palette — 2026-10-17

Ethan found the amber selected-passage halo out of place. Preview passages and editor target lines now reuse the existing theme accent with a quiet tint and thin edge; navigation no longer flashes an outline or borrows warning colours. Keep whole-file views unselected and honour reduced motion. This is a shared viewer style, not a skill-specific override. User-requested.

## Yellow gutter targets and per-answer context — 2026-10-17

Ethan clarified that a target passage needs only a thin yellow line from its start to end in the existing gutter, without a blue fill or extra gutter width. This supersedes the theme-accent wash above. A table's overflow wrapper clips an outside shadow on the table itself; place that rail on the wrapper. CodeMirror can mark the existing line-number gutter through `gutterLineClass`, without adding a new gutter. Manual dark/light checks and equal before/after gutter measurements verify the result.

Every actual main and inline answer arrow now has its original-question hover link immediately afterward. A rainbow question above the answer does not remove that requirement; distinct sub-answers need matching source questions. This reuses the existing hover convention, with no automatic enforcement hook. User-requested.

## Yellow block fill with a separated gutter rail — 2026-10-17

Ethan clarified that the previous gutter-only interpretation was insufficient: restore the soft yellow fill for every selected text block, not just a table, with a thin full-height rail separated from content in the existing gutter. Keep one rail attached to the preview container, measured from the selected block; this avoids clipping in table/code wrappers and keeps nested-list bullets clear. Resize, image loading and disclosure changes must realign it. Fenced-code source maps belong on the block wrapper only: mapping the inner `<code>` selects and paints inline fragments rather than the complete fence. This supersedes the gutter-only appearance above. User-requested; verified with paragraphs, headings, lists, nested lists, quotations, code and tables.


## Escape angle brackets inside hover destinations

Markdown angle-wrapped link destinations still reject unescaped internal `<` and `>`; a type expression can therefore make the entire hover link render as raw text. Escape the destination rather than stripping source characters. `scripts/hover-link.py` also preserves backslashes, entities, URL punctuation and literal percent escapes; `tests/hover-link.test.mjs` checks one parsed link and exact decoded text. Multiline/control-character input falls back to the real context viewer. Parser success is separate from native popup appearance. User-requested prevention — 2026-10-18.

## Website reply examples must match actual marker placement

User correction — 2026-10-30: demo-only source jumps had accumulated after every rainbow reminder, with duplicate links and attention fingers beside older opening answers. Keep the normal answer arrow; put attention fingers with closing takeaways or next actions and actual context viewers in named body links. Compare the entire gallery, including older walkthroughs, with recent real replies. The website tests now check that questions carry no navigation links, answer rows have only their answer marker, and fingers close the main content. These checks cover the demonstrated structure, not model obedience.

Self-improved — 2026-12-02: a closing website-action heading needs the existing `.sec[data-kind="other"]` wrapper; the gallery placement check finds its enclosing `p` or `.sec`. A bare heading failed the unchanged “takeaway summaries and user actions close the main content” test in [run 46735035957](https://github.com/EthanSK/response-preferences/actions/runs/46735035957), fixed by [0c2580e3](https://github.com/EthanSK/response-preferences/commit/0c2580e3e819ca21827e33da97108cee889adb2e). The pre-push build had passed because `npm run build` only generates assets; this package's complete local target is `npm run check`, which also runs the Node gallery/viewer checks and Python helpers. Keep that existing assertion; a successful build alone does not cover the example's structure.


## Preserve operational clauses when moving dated rule notes

User-requested — 2026-11-02: deduplicate the response guide without removing useful rules, reasons or examples. Several dated self-improvement notes had operational clauses after their incident evidence. Keep those clauses in the current core when moving the historical explanation into `references/rule-history.md`; match actual dated notes, not the literal `Self-improved — YYYY-MM-DD` template. A baseline-to-candidate preservation review caught both risks during editing. The final cleanup preserves the read schedule and style contract; smaller text alone does not prove faster replies or future model obedience.


## Merge repeated input before formatting answer blocks — 2026-11-07

A stored Claude reply repeated the same five rainbow questions and their answers within one final reply. The raw opening and linked Agent Flow timeline contained those same authored requests. The duplicate output is verified; the model's internal reason is not. Deduplicate by intended meaning before applying the question/answer-block layout, preserving opening-only edits, additional details and genuine corrections. Syntax/structure checks cannot establish that two valid blocks answer the same question. Keep the clarification in the shared Response Preferences core so both Codex and Claude use it.


## Use the full native vivid destination range — 2026-11-15

The first procedural prototype used 144 destination ticks. In a fixed sample of 10,000 consecutive 12-word colour profiles, that repeated 259 profiles. Using all 828 native vivid shades as possible destinations (TURN 247, nudge 0–70) repeated none in that same sample, without changing saturation or adding a table. Short-pattern diversity needs measuring separately from the full stream period; neither a large counter nor a huge period proves unique short quotes. Public example colours are now regenerated automatically from the same helper by scripts/build-demos.py. The older 144-tick constants above are historical prototype measurements, not the current defaults.

## Recognize reply LaTeX before Markdown escape parsing

A live original-reply preview showed five literal underline commands even though the saved reply had ten valid math spans. Markdown-it handled the backslash delimiters as Markdown escapes, and the existing KaTeX validator only checked authoring syntax. The preview now recognizes explicit math before the escape rule, shares the validator’s KaTeX renderer, embeds WOFF2 fonts, and preserves code, prices, and the saved original. The same original rendered all ten spans in the installed viewer on Chrome. This does not establish how Codex renders its chat transcript.

## Resolve a live document's references from one registry snapshot

Self-improved — 2026-12-05: a document with 24 references caused 25 complete registry reads. As the shared file index grows, that repeated JSON parsing delays document loading and competes with other viewer tabs. Resolve the document and its registered references from one fresh snapshot per GET request; keep save revision checks and file/symlink validation intact. The regression test verifies all 24 links resolve while the registry is read once. A faster HTTP response still requires a rendered-browser check before a failed link is handed back.
