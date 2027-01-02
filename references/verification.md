# Verification and preference coverage

Read this when changing the skill, auditing prior requests, or testing the response format. The current SKILL.md is the operating contract; this reference defines verification, not another competing set of preferences.

## Before sending

0. Start immediately after the previous assistant final reply and list the human user messages up to this final reply. For the first final reply, start at the beginning of the chat. Include interruptions and corrections; exclude automatic context, system messages and tools. Privately map the distinct questions, requested actions and steers in that window to exact text in the final draft. One answer may address multiple items, but a task-checklist entry or silently followed instruction is not an explicit answer.
   Test a previous final reply followed by two user messages separated by commentary: this window contains two user messages regardless of the older task's message count. A final reply that answers both of their distinct asks may report 2/2 addressed; changing the first ask to only “I will check” must not claim it resolved. An explicit unresolved status addresses the question but is not completed work. Older unfinished work remains tracked separately and must not inflate these counts. Only final replies print the footer; no automatic counting or repair hook is added. User clarification — 2026-10-13.
1. Read the current installed core at task start, after compaction or a response-style correction, at least every 10 assistant messages (commentary included), and immediately before each final reply. Before presenting or restating review findings, reread the installed global and applicable project review contracts too. Old replies, screenshots and earlier in-memory skill text can contain superseded rules.
2. Check the actual draft. Skill announcements need 🧠, magenta upright-serif names and a separate working ↗ for each name. Apply the response-preferences silent-use exception.
   Apply the same full check to main chats, side chats and voice-derived chats, including a short explanation of slicing. Verify its descriptive question context, rainbow question, phase-appropriate markers, useful underlines and colours. Use non-mutating helpers for a read-only conversation. User-requested — 2026-11-11.
3. Apply the same skimming test at the start and throughout. Try a complete “Yes”, a qualified “Only when docked”, and a progress update like “I’m checking the final upload”. In “I’d check the backup first”, “I’d” can stay plain while “check the backup first” carries the advice. Verify bold instead of LaTeX on a remote phone, and leave requested exact output unchanged.
   Review meaning manually: answer the specific question first, keep the answer understandable without rereading its excerpt, distinguish success from information and live progress, and apply colour selectively to self-contained clauses or sentences. Read every coloured bit from its first word, without its surrounding prose; check it still names the subject and makes sense. Check important bold wording has an underline on the same words, including opening answers and list lead-ins; bold alone does not satisfy scanning. In each working or final reply, assume unmarked text may be skipped. Check that useful cues run through substantial explanations and lists, not only the opening or heading. Inspect the actual explanatory body for other important details that lost useful underlined scanning cues. A substantive draft with zero body underlines fails this check even when bold, colours, rainbow questions and all other formatting are correct; revise it before sending. Underlines only in labels or a footer do not establish that the explanation is skimmable. Read the selected clues in order: check they retain crucial negations, uncertainty and conditions. Let the content determine the cues, with no sentence or paragraph quota. This is a semantic draft check, not a mandatory checker invocation or automatic repair. Working commentary uses normal-size markers. Exact quotations, code and links stay untouched. Keep markers inline for short statements and above sections with multiple paragraphs/blocks, followed by a `⌄` chevron. Final replies use lowercase `\huge` with the caret rendered as `\(\raisebox{0.3em}{\Large\text{⌄}}\)`. Keep the return arrow beside the opening answer even when a table, list or code block follows. Tables use ordinary-sized markers and category text.
   Test a question about when guidance changed alongside a separate decision about what to do next. Hide everything after each first answer. The date and the recommendation must both remain visible under their own topics. If the date only applies to a whole page, that limit belongs beside the date. Do not turn an unsolicited recommendation into a question attributed to the user.
4. Use the complete short patterns in the core skill. Check each opening `\(` has its closing `\)`; `}}` closes the underline commands, not the expression. User correction — 2026-10-05. For a tricky expression or skill maintenance, `scripts/check-reply.py /absolute/reply.md` is an optional syntax diagnostic. It does not need to run for every outgoing reply. Prior check results never prove a new reply is correct. User-requested simplification — 2026-09-22.

The checker is deliberately limited. It catches common structural regressions in conventional Markdown/LaTeX replies, including the missing-magenta announcement that prompted it. It does not parse every Markdown or LaTeX construct, decide what is important, choose useful underlined words or guarantee sentence coverage, prove a link supports a claim, detect every omitted marker, inspect the Codex renderer, or force another model to obey instructions. A passing result is not a guarantee of perfect formatting.

Visible coverage counts are disabled by default; see [the dormant rule and restoration procedure](coverage-footer.md). Use `--require-question-coverage` only during an explicitly enabled coverage-format diagnostic. It requires the line only in final replies and checks its structure, arithmetic bounds, final wording and placement at the end of the reply body; commentary rejects coverage even without that opt-in flag. It cannot infer the real questions or certify that Y answers exist. Keep legacy snippets usable without that opt-in flag. No automatic reply hook is added.

## Coverage map

| Area | Current contract | Verification |
| --- | --- | --- |
| Vocabulary | Closed 20-marker global list plus user-approved scoped extensions, no inventions; ↗ only opens references | Reply checker; website vocabulary test; meaning review |
| Activity and outcome | 👀 starts inspection, 🐌 live work, ✅ confirmed success, ❌ failure, 🐞 actual bug; other information uses ⓘ | Manual semantic review with activity/outcome cases |
| Tests | 🧪 marks test information, progress and results with explicit status; 🖥️ remains Computer Use and 🐞 actual bugs; automated results stay uncoloured | Reply checker in both phases; home/export examples, test popover and filter |
| Planning and brainstorming | 🛠️ is one shared category for options, approaches and next steps; ⓘ remains facts and 🐌 execution underway | Reply checker in both phases; home example, click popover and planning filter |
| Other meanings | 🫵 user action, 🤨 unusual, ⚠️ caution, ❓ uncertainty, 💡 recommendation, ⚖️ trade-offs, ⛔❗ external blocker, 🧠 skill use, ➕➕❗ extra scope, ⮑ answer | Closed vocabulary and website meaning controls |
| Marker placement | Left aligned, before content; inline for a short statement, standalone with a visible ⌄ chevron for multi-block sections; the return arrow stays beside its opening answer | Reply checker; website structure test; desktop/mobile inspection |
| Marker size | Plain normal-size markers in commentary, including 🧠, except an enlarged ⮑ direct answer; lowercase `\huge` in final replies; normal-size table labels | Phase-specific checker fixtures; website marker size and screenshots |
| Highlighting | Selected self-contained red/green/orange/cyan clauses or sentences in normal-size text; no new colour meanings | Checker; website computed styles; manual reading of each highlight in isolation |
| Computer Use and automated checks | 🖥️ with explicit manual-test status; Manual checks lists only checks the agent ran, and checks for the user use a 🖥️🫵 Manual checks for you heading; green only for successful manual tests, never automated tests/lint | Manual semantic check; website example and global/project marker tests |
| Underlined scanning cues | Let the agent choose emphasis by skimming value and content; preserve coherent meaning, negatives and conditions | Manual skim of selected cues; website quote/link preservation and scanning examples |
| Skill references | 🧠 announcement, each skill name magenta upright serif with a real adjacent ↗; preference skill used silently | Historical failure fixture; local destination check; website computed styles and links |
| Reply context | Relevant question/excerpt in selectable chunks of at most 64 visible characters, with the helper's per-word blended rainbow (new destination every six words), user's perspective, answer outside it and self-contained | Quote helper validates its authored KaTeX directly; general checker still excludes evidence; manual wording and width review |
| Original message | Exact source text, heading Your message, images preserved best effort, actual file link | Context helper and image-preservation tests |
| Markdown/code links | Generated HTML by default, specific verified line when relevant, source retained | Generator, parser source maps, target-line and editor tests |
| Viewer | Preview/edit/split, syntax highlighting, search/replace, undo/redo, downloadable copy; explicit picked-file saving only | Viewer tests; browser interaction and screenshots |
| Tables | Approved emoji plus category text, consistent grouping, no decorative new mappings | Website table and manual review |
| Annotations | Descriptive In response to sentence grounded in real context, then a separate rainbow question in the user’s perspective, then the answer; required inline directives; related answers grouped | Manual review; quote content excluded from reply lint |
| Notifications | Current separate integration's live exact-chat-title and status/summary contract; metadata stays out of replies | Reply checker; native integration tests and fit check separately |
| Answering model | Each answer ends with the current turn’s verified model or `Model: unverified`, subject to exact-output and required-footer rules | Match each actual assistant message to its turn. Check two consecutive answers with different models in one chat, a picker change after an earlier answer, a routed model such as Claude Opus, and missing or conflicting metadata. A stale draft footer should be replaced before sending |
| Other-model contributions | Short cyan Models line once at each other-model invocation's start and end; no repeated polling/progress/reuse notices; verified model and role; omitted for chat-only work; before required final footers | Semantic check against actual run metadata: one invocation across several progress messages gets two notices, a new invocation gets its own pair, and chat-only work gets none; format demonstration and rendered sample |
| Sharing and maintenance | Public repo and Pages, README/site checked each change, installed/source/remote reconciled, normal push | CI; static validation; generated demo consistency; live bytes and install verification |

## Preference changes and unresolved experiments

### Formatting complaints are not exceptions

Self-improved — 2026-09-09: a formatting complaint was incorrectly interpreted as a plain-text request. Check this semantic boundary before using the exact-format helper: “Why is the formatting broken?” requires repairing the styled reply and checking it; “Reply in plain text without LaTeX” explicitly permits an exception. The checker cannot infer user intent, so a quoted complaint alone is not evidence of approval.

Use the latest explicit choice, not every historical experiment simultaneously. The final choices supersede the old smiley/default-tick pattern, original ⏎ glyph, spinner, grey highlight, short whole-message summary, removed quote borders, always-standalone markers, coloured LaTeX inside links and word-labelled opening links. Preserve current notifications rather than restoring their earlier title/body arrangement.

Ethan confirmed and adopted the original-text-as-destination hover control on 2026-09-07. A short single-line question appeared in the native Codex popup with a leading slash. This is a hover-only exception, not a working file link. Keep real context viewers for attachments and clickable context. The hover helper has parser regression tests for angle-bracket type expressions, backslashes, entities, URL punctuation, literal percent escapes and Unicode, checking one intact link and exact decoded source text. Multiline/control-character input is rejected for the real-viewer fallback. These tests establish Markdown syntax and preservation, not native Codex popup appearance for those cases; distinguish that limit from the successful short-text trial. User-requested hardening — 2026-10-18. The website preview is a simulation, not evidence of native rendering.

Native notification banner duration is outside this public package. Doubling it was requested, but no supported measured implementation was established. Do not claim that wording changes or a successful send doubled its duration.

## Maintenance checks

Run `npm run check`, the static-site validator, and skill validation. Regenerate affected public demos. Inspect the changed site in the user's selected browser; test meaningful interactions and both wide/narrow layouts when layout changes. Verify published assets match the committed files and the installed checkout contains the same current skill. CI checks do not block direct Git pushes or Pages deployment by themselves; inspect their result before reporting completion. Never force-push, discard concurrent changes, publish private context, or rewrite old preferences merely to make a test pass.

## Opening answer before a table

The table below does not move the return arrow onto its own line:

```markdown
> How about now?

\(\huge\text{⮑}\) \(\underline{\textsf{The sample copy finished}}\). \(\underline{\textsf{The upload is still waiting}}\).

| Item | Status |
|---|---|
| Sample copy | ✅ Finished |
| Upload | 🫵 Waiting for your destination choice |

\(\underline{\textsf{The copy is ready.}}\) Choose a destination before the upload can start.
```

Use a separate section marker only when the purpose changes. Supporting blocks alone do not require a standalone return arrow.

Test a reply with two comparison tables. Hide both tables. The first sentence after each should still explain its result, recommendation or uncertainty. “All three agree” fails unless it also says what they agreed on.

## Original intent after a handoff

Run `python3 scripts/check-reply.py /absolute/reply.md` on the entire corrected desktop draft. The default final check expects a direct answer, including results relayed from another chat. Use `--commentary` for work updates and `--notice-only` only for unsolicited notices with no user request to answer. A direct answer in either still needs its own quote. Keep exact formats and remote-phone replies outside this desktop check.

Try “Please add an expandable list” sent through another chat with instructions to report back briefly. The reminder should say “Please add an expandable list”. “Report back briefly”, “Task completed” and a made-up question all fail the meaning check. Remove the entire opening block, just the rainbow line, just the context, the quoted spacer, or the second answer’s reminder. Each should fail. Check that a genuine status-only update still works. The checker cannot tell whose words the quote contains or spot an entire second request dropped from a draft. Match each original ask to its visible answer by hand.

## Annotation context and short reminder

Repeat the rainbow check in a read-only side conversation with an Agent Flow full prompt: each distinct answer gets a visible rainbow question based on its authored words immediately above an enlarged ⮑. Run the documented standard-input helper with an explicit offset and verify the shared counter remains unchanged; source tracing and formatting must not mutate the main workspace. User-requested — 2026-10-27.

Apply the [one-sentence context check](../SKILL.md#read-and-check-reliably) with the question, answer and history hidden. “The export settings” fails. “The export ends a frame early when two clips meet, cutting off the last caption” gives enough context to recall the issue a day later. Check the statement against the actual source, including any uncertainty. Preserve exact quotations and the rainbow question’s meaning and length. User-requested — 2026-10-28, clarified 2026-12-15.

```markdown
> **In response to:** An earlier reply claimed that the full annotation replaces the short question.
>
> Can I still see my short question below the full annotation?

\(\huge\text{⮑}\) The short question stays visible, directly above the answer.
```

Test missing, empty, late and repeated-source context for both commentary and final replies, including a brief permission follow-up answered while tools continue. A two-answer draft needs two correctly paired descriptive context sentences. Reject the old Problem at hand field as a substitute. For an Agent Flow selection `if (count <= 100) return smallWorker;` followed by “Why this limit?”, explain that the selected code chooses a worker based on a count, preserving the exact code if quoted and keep the user’s question in rainbow text. Repeat with coloured/escaped selections and a supplied native annotation reference; preserve actual source attribution and never invent an index.

Run `scripts/check-reply.py /absolute/reply.md --require-annotation-context` to require the source field even without rainbow markup. Check a quote after the answer fails and a complete source/question/answer sequence passes. This optional diagnostic verifies structure, not whether a sentence explains the right subject clearly; verify that manually. No automatic repair or continuation hook is added.

Any optional real-context link must point to the original-message viewer. Keep every real annotation’s supplied inline directive with its answer. Do not underline or paraphrase exact source quotations. A hover link is optional; a hidden question without its visible rainbow reminder fails the answer-layout check.

## Attention finger coverage

Check that working commentary has no attention fingers. The final reply normally has one 🫵 at a real user action near the end or one 👉 with its brief self-contained takeaway summary near the end of the main content; two are appropriate only for distinct important items. Retain essential caveats in the summary. Quotations and code examples do not count. The checker defaults to final mode; use `--commentary` to require normal-size markers, an enlarged ⮑ direct answer and no fingers in work updates. Website checks cover near-end takeaway ordering, question/answer pairing, and final-only markers and footers. Review the caret visually: smaller than the emoji and raised toward its vertical centre.

## Context when scanning backwards

Read each rainbow reminder without the answer or context block. For “if it's like a one-time thing” about pausing hidden components, check that the reminder names the resolved subject, such as “Can we pause the whole hidden component at once?”. For a self-contained “Can you pause hidden Comments refreshes?”, keep the wording; when the subject is genuinely ambiguous, preserve more relevant context instead of guessing. Keep questions/requests in Ethan's perspective, the exact annotation/source quotes unchanged, and the existing 80-character maximum. These are manual semantic checks; syntax validation cannot resolve a pronoun. User request — 2026-10-04.

Read each annotation answer without the later sections. A term such as “attached” must be explained at its first mention: “The panel stays attached — Angular can still update it while it is hidden.” Include the relevant limitation there too, such as ordinary subscriptions needing their own pause. “More clarification below” may introduce extra detail, but must not postpone an explanation needed to understand the first answer. Repeat this check for ordinary and side chat replies. This is a manual semantic check; syntax tests cannot prove the explanation is complete. User request — 2026-10-04.

In working and final prose, pick a later underlined cue in each paragraph, then read it with the first cue. The first should name the concrete topic so the pair makes sense without searching other paragraphs. Use `skill-update decisions` followed by `agent-based`, not an isolated `agent-based`. Re-establish the subject when the topic changes; do not expand every cue into a whole sentence. This is a semantic review, not something the structural checker can prove.

## Inline prose overflow

A long single coloured `\textsf` expression with nested underlines was visibly clipped in Codex desktop 26.901.51231 (8109). The bundled `.katex .base` uses `white-space: nowrap` and inline-block layout. A synthetic reproduction using that client's KaTeX JS/CSS measured 1069px of content in 700px and 316px paragraphs; a short complete coloured statement plus ordinary supporting prose fit both widths. This is an authoring workaround, not an app-renderer fix. The public website uses HTML/CSS and cannot establish native rendering.

Ordinary Markdown surrounds short complete style expressions. The optional checker rejects styled chunks above 64 approximate visible characters and malformed LaTeX. It does not measure glyph widths. Links, code, paths, literal quotes and mathematical expressions without prose text commands remain explicit exceptions.

## Viewer link existence

For a read-only instruction audit, point to a specific paragraph in the original Markdown with the live viewer's verified `#L...` target. Check that the service returns that original source and that the link selects the intended passage; an ordinary file-and-line link or an underlined reply heading is not passage highlighting. Keep the audited source unchanged. User-requested — 2026-10-20.

When investigating a missing passage highlight, open the exact URL the descriptive link will use, with its fragment, in the selected browser. Verify that the first viewport has scrolled to the intended passage and that the yellow fill and gutter line are visible. The Codex workspace preview is a different destination. Link to the shared viewer from the passage name and label any required workspace link separately. An HTTP response or the presence of a hash only verifies part of the flow. User-requested — 2026-11-18.

Self-improved — 2026-10-04: a skill announcement linked a guessed fingerprint path that did not exist. Regenerating the viewer returned an existing file. Copy the helper’s exact output and check `Path(returned_path).is_file()` before posting; this verifies link existence, not document accuracy or browser permission. A nonexistent synthetic path must fail the same check.

## Prices in styled prose

Self-improved — 2026-10-09: an unescaped dollar sign in a fully closed underline produced red raw commands. `test_prices_render_with_currency_in_plain_and_styled_text` verifies that the existing KaTeX diagnostic rejects `\(\underline{\textsf{Pro $500 upgrade grants access}}\)` and accepts both `\$500` inside the cue and `$500/month` outside it. Closing-delimiter checks alone cannot catch this separate authoring error. Reading the rule or testing an older reply does not validate the current draft; the checker stays optional and cannot force model obedience.

User correction — 2026-10-09: dollar signs and prices are allowed; the agent handles their formatting. The same renderer test covers literal dollar prices in ordinary Markdown and escaped dollar prices in underlines, colours, including decimal and comma-separated amounts. This verifies valid syntax, not future model compliance.

## Literal symbols in styled prose

User-requested hardening — 2026-10-09: keep ordinary symbols usable and visible, especially percentages, without prohibiting them or changing their values. `test_percent_cues_preserve_the_complete_visible_text` rejects both fully delimited bare-percent failures and accepts their escaped forms. `test_styled_literal_symbols_preserve_visible_text` checks underlines and colour text with percentages, dollars, hashes, underscores, ampersands, literal braces, tildes, carets and backslashes. It compares the renderer's visible text with the original literal text, rather than only checking for a successful parse; real mathematical subscripts and colour arguments stay covered separately. The core, detailed guidance, README and website examples use the same allowed-symbol rule. Renderer tests prove syntax and preserved visible text, not that every future model will follow the instructions or that native Codex has rendered a future reply correctly.

## Colour declaration and closing braces

User-requested clarification — 2026-10-09: a coloured percentage in the fourth row of an emitted table had one extra closing brace: `\(\textsf{\color{#67e8f9}100\%}}\)`. Its corrected form is `\(\textsf{\color{#67e8f9}100\%}\)`. The percent was already escaped and the colour-code hashtag was valid. The source session's last skill read contained both the existing one-brace colour ending and the allowed-symbol guidance, with no truncation notice; no draft-check invocation was logged before that final. This is an authoring error despite available instructions, not evidence of missing symbol support or a parser accepting the fault. The trace does not establish the model's internal reason for adding the brace.

`test_compact_colour_and_underline_values_have_distinct_endings` verifies accepted colour and underline forms preserve the visible `100%`, and that the extra brace is rejected. `test_extra_closing_brace_in_fourth_table_row_is_rejected` passes the complete synthetic four-row Markdown table through the reply checker, verifies the row's KaTeX error, and verifies its corrected table passes. The existing renderer already detected the malformed cell; its implementation is unchanged. The instructions now explain the group boundary beside a complete compact-value example. These checks prove the repaired syntax and diagnostic coverage, not future model compliance or native Codex appearance. No mandatory per-message check, automatic repair hook or continuation was added.
