# Response-rule history

Read when auditing the reasons for a response rule, investigating a recurrence, or revising its checks. The original notes from Ethan’s 2026-11-02 consolidation are followed by later additions grouped by topic. The current [SKILL.md](../SKILL.md) governs operation; these dated passages preserve provenance and explanatory context rather than a separate rule set. User wording and examples elsewhere remain in place.

- [Original audit notes](#note-1)
- [Reply coverage and scanning](#reply-coverage-and-scanning)
- [Links and formatting](#links-and-formatting)
- [Project scope and publication](#project-scope-and-publication)

## Note 1

Self-improved — 2026-10-27: a mistyped host made a skill link unusable (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 2

Self-improved — 2026-10-29: a requested example link displaced the pending implementation and test summary (Codex task: 01a06e80-5360-7cb2-9ed6-bf97e3311859).

## Note 3

Self-improved — 2026-11-02: an active-work follow-up lost its question context (Codex task: 01a192d9-8cab-7dc2-9c87-af1638c51c75).

## Note 4

Self-improved — 2026-10-28: a post-compaction update omitted its cue before the core was reread (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 5

Self-improved — 2026-10-28: an inferred count drifted during cloud waits; an explicit pre-send count makes the refresh check concrete (Codex task: 01a17d63-89ad-7ce3-9167-1f9aa673eb24).

## Note 6

Self-improved — 2026-10-25: long-running cloud status updates must not bypass the refresh check (Codex task: 01a16aa1-69de-7931-895b-e0b6cd9f9409); a deployment-to-migration switch also lost the count (Codex task: 01a173bb-f738-71c1-979e-2bd678bf5d3a).

## Note 7

Self-improved — 2026-10-27: the new-failure boundary and pre-send interval checks catch lost counters during E2E diagnosis and repeated CI polling (Codex task: 01a16aa1-69de-7931-895b-e0b6cd9f9409).

## Note 8

Self-improved — 2026-10-27: counting announcements alongside progress updates prevents a mixed-workstream refresh omission (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 9

Self-improved — 2026-10-28: a progress cue lost its closing backslash before punctuation despite the existing delimiter rule (Codex task: 01a17d63-89ad-7ce3-9167-1f9aa673eb24).

## Note 10

Self-improved — 2026-09-24: a red `not 100% sure` cue was misdiagnosed as missing delimiters; the session log showed both delimiters and a bare `%`. Evidence: `LEARNINGS.md`, “Everyday percentages and hidden delimiters”.

## Note 11

Self-improved — 2026-10-28: an incident disclosure was sent without any scanning cue (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3). This is a semantic draft check, not a mandatory checker invocation.

## Note 12

Self-improved — 2026-10-27: compact E2E status updates repeatedly lost every scanning cue (Codex task: 01a16aa1-69de-7931-895b-e0b6cd9f9409).

## Note 13

Self-improved — 2026-10-28: an E2E setup failure was called a running journey before the runner started (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 14

Self-improved — 2026-10-25: an active orchestration step was reported as browser execution before its native start evidence (Codex task: 01a173bb-f738-71c1-979e-2bd678bf5d3a).

## Note 15

Self-improved — 2026-10-27: a policy-checklist update incorrectly treated document changes as exempt (Codex task: 01a17dae-b7d0-7f51-9c76-a88fe960534d).

## Note 16

Self-improved — 2026-10-27: a later link still did not repair a progress update sent without its source (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 17

Self-improved — 2026-10-27: repeated progress updates omitted the link until a follow-up (Codex task: 01a17e73-b7ca-7290-bf59-1bf8f2dd9ae3).

## Note 18

Self-improved — 2026-10-27: a progress reply named the changed audio window but linked an earlier helper block (Codex task: 01a17dbf-0b72-7981-b9c2-12447453dcbb).

## Note 19

Self-improved — 2026-10-29: a test-change explanation linked the spec-writing skill instead of the actual spec; source identity must be checked as well as URL syntax (Codex task: 01a18388-a68f-7fe2-8dec-1a61e3d89e25).

## Note 20

Self-improved — 2026-10-31: a fresh probe result reused an earlier audit link; create the result-specific link before drafting its recap (Codex task: 01a18920-a780-70f0-ba0a-1e9dfae6088c).

## Note 21

Self-improved — 2026-10-29: a progress reply sent an unfinished source-link placeholder despite the existing requirement to prepare links first (Codex task: 01a16aa1-69de-7931-895b-e0b6cd9f9409).

## Note 22

Self-improved — 2026-10-25: include numerical result summaries in the bold-word scan after a progress update omitted their underline. (Codex task: 01a173bb-f738-71c1-979e-2bd678bf5d3a)

## Reply coverage and scanning

- 2026-12-30. Expanding a long Tasks list in chat disrupted the layout. The [task summary](tasks.md#end-every-message-while-tracking) now opens the current checklist in the side browser from both progress and final replies. Keep it beside the model settings.

User correction — 2026-12-30. A chat title with 🫵 led to repeated “no action needed” messages while work was still underway. The [title reminder](chat-titles/guide.md#keep-outstanding-items-in-the-latest-reply) belongs only at the end of the final reply.

- 2026-12-29. In the example reply, the model settings and Tasks took two rows even with room for both. The [task summary](tasks.md#end-every-message-while-tracking) now includes the answering model line.

User-requested — 2026-12-26: “Often the first word or phrase is all I need to read, but often it doesn't get underlined.” The earlier body check could pass with a plain opening answer and a useful cue later. The demo also overgeneralised from isolated nouns to all one-word cues. A single word can give the full answer. Ethan clarified “only if it fits the rule for underlining, which it usually does.” The earlier wording made the opening sound compulsory. The usual test is what the underlines tell someone skimming the answer.

Self-improved — 2026-11-09: a Realivy announcement omitted its purpose cue despite the general commentary check (Codex task: `01a17dae-b7d0-7f51-9c76-a88fe960534d`).

Self-improved — 2026-11-30: the VS Code reset final omitted the DevTools/no-restart explanation supplied in commentary, and Ethan's screenshot showed the question above a final that did not answer it (task `01a22cc7-9c3c-7c91-b30b-791c9eebe298`).

Self-improved — 2026-11-02: an unrecorded count let a progress update exceed the interval.

Self-improved — 2026-12-01: a render-only pass missed these visible requirements in Analytics replies (task `01a208f6-6a21-7092-ac78-3ca7d13679c6`).

Self-improved — 2026-11-09: a linked progress explanation omitted its underlined cue; a source link does not replace the cue.

Self-improved — 2026-11-26: resumed progress updates omitted cues and a later cue omitted its closing delimiter (Codex task: `01a178cb-6a97-7ef0-a550-fa8a58547294`).

Self-improved — 2026-11-03: a one-sentence lint wait omitted its cue after a long test run.

Self-improved — 2026-12-04: this catches a context-only answer after a failed formatting helper (task `01a17dae-b7d0-7f51-9c76-a88fe960534d`).

Self-improved — 2026-11-23: terse follow-ups in the drag-edge task lost question context and scanning cues (Codex task: `01a204d3-c4ef-7a23-b567-1653568ed203`).

Self-improved — 2026-11-10: a completed-review recap used the active-review marker (Codex task: `01a17fc9-2554-7772-a4e9-641816b1f486`).

Self-improved — 2026-11-16: a direct answer inside working commentary missed its question context (Codex task: `01a1e200-27c7-7ba2-8d16-b19d85aba01b`).

User correction — 2026-12-29. A requested implementation arrived via another chat. The answer opened with a success marker and omitted the entire original-intent block. The old default diagnostic accepted the reply because there was no arrow to inspect. Check from the original request even when it is an imperative. See [handoff regression checks](verification.md#original-intent-after-a-handoff).

## Links and formatting

Self-improved — 2026-12-24: a progress update included a temporary document ID. The [viewer check](viewer.md#check-custom-viewers-before-linking) now requires the verified result before drafting the link.

Self-improved — 2026-12-15: a rule update linked an earlier skill announcement for a different file.

Self-improved — 2026-12-09: repeated extra braces broke new commentary cues after an earlier corrected draft passed; compare each actual outgoing cue, not a previously checked reply (Codex task: `01a1c11d-57c8-79f3-bb73-3549cdeaf19e`).

Self-improved — 2026-11-20: make the existing final-draft check executable after a reported delimiter failure (Codex task: `01a1e4d9-9f64-7621-92ef-7bc6d6aa2a02`).

Self-improved — 2026-11-15: a proposal omitted the closing backslash (Codex task: `01a19409-9c61-7a93-9d9c-ee26b3432774`).

Self-improved — 2026-12-05: the testing-guidance reply omitted underlining from its final takeaway (task `01a24399-cd04-7872-87ae-244624762559`).

Self-improved — 2026-11-09: a Fixed finding left its successful attempt/retry count bold without an underline (Codex task: `01a1826f-6a12-7d73-bbf5-0be7784610f2`).

## Project scope and publication

Self-improved — 2026-12-05: a global testing-guidance answer incorrectly included Env (task `01a24399-cd04-7872-87ae-244624762559`).

Self-improved — 2026-12-06: separate publication checkouts had left the daily-use skill on an earlier Git history after a licensing rollout.

## Code review timing

2027-01-01 — The user asked for “nice big blue text” as soon as production edits finish, showing the next activity so review can start before testing finishes. See [Phase and placement](../SKILL.md#phase-and-placement).
