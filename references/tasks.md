# Expandable task list

User-requested — 2026-12-29. “If I give you a bombardment of tasks” or “it starts to get a bit much to handle”, start a simple to-do list automatically and work through it yourself. Assume the user may open it every second or third message to check nothing got mixed up or missed. Aim for 10 out of 10 good-faith effort on each item. Never award a 10 by default.

## Keep one list

- Use the existing accumulated checklist for this chat. Turn each separately checkable request, however small, into an item. Include earlier unfinished work. Merge repeated speech, pasted copies and quotations of the same ask. Keep independent details separate. Leave a simple one-off reply alone.
- Start as soon as the risk appears. Update immediately on additions, corrections, attempts, results and blockers, before each progress message or final. Read it back after compaction or resumption. Work through actionable items without waiting for the user to manage them. Respect all existing permission and stop boundaries.
- Use stable IDs. Reopen the same item if verification fails. Retain changed instructions and reasons in history. Mark explicitly replaced or withdrawn items superseded or cancelled, naming the replacement or reason. Keep them visible outside the active total. Never treat a status question as cancellation.
- Before every reply, compare the actual requests and later changes with the rows and what was really checked. A plan, delegation, edit, passing test, deployment and user acceptance are different outcomes. Leave open, working, partial, pending, blocked and unverified work visible with the missing step. Report blockers in the reply too. Keep tracking through the closing reply and resume on a follow-up. Do not attach a finished list to unrelated work.

## Update and check

From the installed response-preferences folder, run `python3 -B scripts/tasks.py` to inspect this chat. The current Codex thread ID selects one private history outside the project. Send changes as JSON on stdin with `--update`. Each row is ID, state, integer effort so far (0–10), evidence or next step, then title for a new or renamed item. Use short safe descriptions. Never copy private prompt text, access links, credentials, personal data or raw logs into the list.

```sh
python3 -B scripts/tasks.py --update --link <<'JSON'
[["export","working",4,"Checking the exported file on a small screen.","Export the report"],
 ["print","pending",1,"Waiting for the export check.","Print one copy"]]
JSON
```

Use a concrete observation or safe receipt, such as a tested width, the checked result or a short commit ID. **X out of 10 effort** is the model’s honest assessment of care relative to the work needed. Zero means untouched. A thorough attempt can still be blocked. Scores and certificates are self-reports. Neither proves the result. Make the evidence checkable and retain earlier attempts.

Only submit `done` after personally completing and verifying that exact task, with evidence and the intent to certify it. The helper adds the small 👍 ✅ statement using this turn’s recorded model. Check the name against trusted current runtime metadata. Never sign for another model, a routed alias or an unknown identity. Use `unverified` if in doubt. A correction removes the current stamp until reverified. Prior events keep their own attribution.

## End every message while tracking

- When the answering model line is due, put Tasks on that same line after the model, effort and speed. Keep the summary together when it fits and let it wrap on narrow screens. Keep any required last footer below it. For routine progress without a model line, use the summary alone. This is separate from the disabled message-count footer. Respect exact-output and higher-priority channel requirements.
- For an inline-capable Codex final, follow the installed Visualize instructions. Set `MODEL_LINE` to the one plain-text line verified for this reply under [Closing lines](../SKILL.md#closing-lines-and-notifications). Run `python3 -B scripts/tasks.py --inline "$DIR/tasks-1.html" --model-line "$MODEL_LINE"` with the exact current thread visualization directory listed as writable, choosing a new lowercase filename per reply. Read back the fragment and use the supported inline reference on its own line. The fragment already shows the model line. Do not repeat it in Markdown or use the last completed task to identify the answering model. Each reply preserves its own snapshot. The summary expands to the individual tasks, evidence, effort and certificates. Earlier updates expand per item.
- For progress or a client without an inline surface, use `--link` and put the printed summary in a Markdown link to the verified local viewer URL. Append the link with ` · ` when sharing the model line. It opens the latest list, even from earlier messages. Keep links on the user’s own machine. Never paste raw HTML or a pretend button. Explain the difference once. If the helper or viewer is unavailable, keep the same checklist in context, give a short honest text update with the missing capability and retain evidence. Never send local links to another device or publish the history.
- Self-improved — 2026-12-29. The normal chat renderer defaults to escaping HTML and the inline surface is final-only. Use the supplied renderer and local viewer directly. Test by opening the summary, expanding history, closing both, and checking one small screen. Also try an unrelated question with no active list. No hook, background watcher or additional agent turn is needed.
