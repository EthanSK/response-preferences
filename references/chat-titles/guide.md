<!-- Generated from the chat title source. Do not edit this distribution. -->
# Chat titles

Use these rules for new Codex chats and requested renames. Before renaming yourself or another chat, reread this guide and check the current full title. A title should always have an emoji unless the user explicitly asks to omit it. Preserve manual choices and leave existing chats alone on resumption or topic changes. Never bulk rename.

“Just the name” keeps a topic emoji. For example, renaming `🎹 Studio | Keyboard shortcuts` to “just Studio” gives `🎹 Studio`. Only omit the icon if the user explicitly asks for no emoji or specifies the entire literal title including its formatting.

### Promoting a Voice chat to its own project

When the user asks to rename a Voice work chat to “just” its project name, promote it to its own chat as if they had created it from scratch. The same applies when they say to promote it, make it its own project or track it as a normal chat. This also applies to rename requests relayed to another chat.

- Keep one emoji specific to the project. Use its existing topic emoji if it fits, otherwise choose one as for an independent chat. Remove the Voice marker, family tile and audience marker. Keep ` (from voice)` as the origin unless asked to remove it. For example, `🎹🗣️🈴🤖 Studio | MIDI (from voice)` becomes `🎹 Studio (from voice)`.
- Rename the same chat in place. Preserve its pin and position. The original assignment and remaining suffix describe its origin. Do not restore the child markers on a later handoff, resumption, audience check or completion. The helper’s `promote` action changes a child’s audience only. It does not promote a project.
- Apply this only to the requested work chat. A normal wording edit, a new follow-up or the end of a call leaves the current format intact. The Voice coordinator retains its own identity.

Run the commands below from **the directory containing this guide**. The Python helpers use Python 3.9+ on macOS or Linux. They keep only local choices under `$CODEX_HOME/state` (default `~/.codex/state`), outside this package. No helper can create, rename, pin or message a chat. If tools, identity, permissions or storage are unavailable, keep existing names, report the specific gap and continue the work. Never infer permission to create a chat from its naming rules.

## Then name the task

1. On the first turn, read the opening request and choose a short, descriptive subject. Prefer ` | ` over a dash to save width. For work branching from a project or app, start with the name the user recognises, as in `🎹 Studio | Keyboard shortcuts`.
2. Resolve the exact destination from the current thread ID or completed creation result. Use the assigned child title at creation. A later user-requested project promotion takes precedence. Check the full title and host with `read_thread({threadId, includeTurns:false})`. Never write back an abbreviated preview or guess an ID from a title or recency.
3. Choose the format before selecting a topic icon. For a Voice coordinator or its direct work child read [Voice family titles](#voice-family-titles). For children and notifications read [Notification and parent-chat emojis](#notification-and-parent-chat-emojis). Finish a new pinned child under [Child audience](#child-audience). For a new standalone chat, always check for a [pinned project chat](#pinned-project-chats), even without a fork or selected project. Put one space between the complete prefix and text.
4. If the title already fits that format, keep it. Use the title at creation when supported. Otherwise use `set_thread_title` for the verified chat only. Check again for manual changes before writing. Verify the actual title by ID. Refresh the visible list if a simultaneous collision is possible. Resolve a collision once by changing only the newly chosen icon when uniqueness is required. Never move a chat to free an icon.
5. Only after a confirmed title change, record the chosen topic with `python3 -B recent_emojis.py record --thread-id "$thread_id" --emoji "$topic_emoji" --family "$family"`. Use a simple family like music, tools, people, art, code or nature. Record the first icon for standalone chats and direct Voice work, the second for an ordinary inheriting child. Skip inherited and reserved icons, audience markers and coordinators. Recording the same choice for the same chat is idempotent.

## Choosing a topic

Compare current titles from `list_threads` across Pinned and manually retained custom sections. Resolve custom section item keys against enough rows from `threads`, even when absent from `pinnedThreads`. Exclude the destination ID, ignore titles without leading icons and compare whole emoji, including joined characters, variation selectors and skin tones. Include secondary topics. Treat inherited matches as intentional. Live titles determine collisions.

For independent and secondary icons, check the last 12 choices with `python3 -B recent_emojis.py recent`. Prefer the concrete noun or concept, such as 💬 or 🗨️ for comments, 🎬 for video and 🎵 for music. If taken, look for another recognisable icon for the same subject before considering a metaphor. Among equally good unused choices, favour a different family from recent icons. Relevance beats novelty. Keep Voice tiles and zodiac reserves out of automatic topic choices.

## Pinned project chats

Use the opening request and context to work out which project or app the task belongs to. Ignore names mentioned only as examples. Look for another chat in Pinned whose full title, apart from its emoji, is just that name. A specific task such as `💡 Home Lighting | Timers` isn't the parent. Check the candidate’s current full title by ID and confirm it’s pinned. Follow local live sidebar checks where available, since the list can miss a pin.

If one clear match has a project emoji, choose the first emoji [as usual](#choosing-a-topic) to represent the actual work. Put the pinned chat’s emoji second. For example, with `💡 Home Lighting` pinned, a new chat about scene colours could be `🎨💡 Home Lighting | Scene colours`. Otherwise use just the task emoji. This is a title cue only. Keep the chat standalone, with no child audience marker or change to its placement or project membership.

## Notification and parent-chat emojis

For an ordinary child, use a verified parent’s first subject icon, then a second icon for the specific subtask, as in `🎹🖨️🤖 Studio | Print labels`. Inherit only the family icon even from a multi-icon parent. Skip a notification parent's leading bell. Use the visible parent of a hidden side chat. The user identifying the parent is sufficient. Read its current title. A similar topic alone does not establish parentage. If uncertain, keep a relevant existing icon. Direct Voice work follows the rule below.

For a notification or approval, start with 🔔 then the verified source icon if known, then the reader marker. Never guess a source. Preserve local notification wording where configured. Examples include `🔔🎹🫵 Notification | Export ready` and `🔔🎹🫵 Can I replace the recording?`. Use a concise permission question for approvals. This guide only determines titles.

## Voice family titles

- A new live Voice coordinator gets a speaking person first, a shared character tile second and a short topic, as in `🗣️🈴 Voice | Weekend`. This identifies related chats at a glance.
- Its new regular work chats get their own topic first, 🗣️ second, the same tile third, then their audience and a trailing ` (from voice)`. Examples are `🍽️🗣️🈴🤖 Dinner (from voice)` and `🎵🗣️🈴🫵 Playlist ideas (from voice)`.
- Only direct creation by that verified coordinator qualifies. Messaging or resuming an existing chat never turns it into a Voice child. A work chat’s own children use ordinary inheritance. Keep notices, approvals and manual choices in their own formats.

Run [voice_family.py](voice_family.py) on the coordinator's host, even for cross-host dispatch. Verify the coordinator ID from call or creation metadata and, for a child, read that parent's current title by ID without turns. Pass the symbols of other visible families together as `visible_symbols`. Run only the matching command.

```sh
python3 -B voice_family.py coordinator --coordinator-id "$CODEX_THREAD_ID" --avoid "$visible_symbols"
python3 -B voice_family.py child --coordinator-id "$parent_id" --parent-title "$parent_title" --topic "$topic_emoji" --avoid "$visible_symbols"
python3 -B voice_family.py lookup --coordinator-id "$parent_id"
```

For a new coordinator, append the plain topic to the returned prefix. Before each new work child, feed the returned prefix and suffix directly into [Child audience](#child-audience). Send the verified parent ID too. Reuse that assignment on retries and receipt. If missing, recover by exact coordinator ID on its host. Never allocate on a receiving host.

The private local file `voice-families.json` keeps assignments in order. Lookup returns the stored symbol or an empty string. Spread out colours across nearby calls. The helper starts randomly, rotates colours, skips visible IDs and favours unused then least recently assigned tiles. Zodiac signs are reserves when every tile is visible. If all are visible, reuse a tile. A legacy parent without a record can supply its visible symbol or reserve one without changing its name. Preserve old pictures and text symbols for siblings and resumptions. If storage fails, use a verified visible symbol or retain the Voice marker and applicable suffix while reporting the gap. Never invent a second assignment.

### Active and resumed voice identity

Preserve the coordinator's original title, icons and family symbol for life, including text follow-ups, later calls and completion of background work. Only repair a previously changed title on request using its verified earlier identity. Leave placement and any saved speech voice alone.

### After voice mode ends

Keep that same identity. Never append `(from voice)` to the coordinator or use the end of a call as a rename trigger.

## Child audience

Choose by purpose. The last icon before the space says who needs to read or act. It never tracks progress.

- 🤖 If it’s just an action and nothing has changed, use `kind: "work"` and `audience: "automation"` through normal success. A routine completion, result, published link, commit or confirmation does not change the audience.
- 🫵 If the purpose is information for the user, use `audience: "reader"`. Reserve `kind: "result"` for a chat created to report findings. Both `notice` and `approval` also take 🫵.

Before dispatching a new pinned child, call [child-title.js](child-title.js) as a pure function. Read the bundled expression and evaluate it in a JavaScript runtime, then pass an object like this one. Keep the unmarked prefix, plain subject and suffix separate.

```js
const input = {action: "create", kind: "work", audience: "automation",
               prefix: "🎹🖨️", subject: "Studio | Print labels", suffix: ""};
```

Use its `title` for `create_thread`. Include the purpose, resolved title and returned `handoff` together in the initial prompt. Exclude the last marker from inheritance, collisions and recent choices. Skip standalone chats, coordinators, reused chats and manual overrides. Never reset a newer 🫵 when verifying delivery.

In the receiving child, check for a later [project promotion](#promoting-a-voice-chat-to-its-own-project) before following the original assignment. If promoted, leave the standalone title alone. Otherwise verify the assigned title. Reassess when the work changes and before finishing. Only if something materially changes and the user now needs to read or do something, such as a significant surprise or decision, immediately switch just the final 🤖 to 🫵 in this same chat. Keep 🫵 thereafter. Leave useful details here and continue working. This never authorizes a message, notification or pin change.

1. Use the child's own `CODEX_THREAD_ID` on its host and fresh `read_thread({threadId, includeTurns:false})` metadata. Pass it as `read` with `{action:"promote", threadId, read, assigned, newNeed}`. Use the exact assigned emoji prefix and only `"read"` or `"act"` for a genuine new need. Skip manual overrides, uncertain ownership, changed prefixes and already marked chats.
2. If the helper returns `setter`, get a fresh read and pass `{action:"verify", threadId, read, expected:before}` with the returned `before`. Only on a match, call `set_thread_title(setter)` directly once. Keep newer wording and the suffix.
3. Verify the same ID again against `setter.title`. Never replay a stale write after a mismatch. Report any verification gap and keep working.

### Keep outstanding items in the latest reply

If 🫵 is in the chat title, there must be a corresponding 🫵 at the bottom of the actual reply, beside exactly what is outstanding for the user to read, decide or do. Apply this to every user-facing reply in that chat, including progress updates, follow-ups and non-Voice chats. 👉 is an information marker and does not replace the title's 🫵. Put the cue near the end of the main content, before model, task and other required footers.

Design that cue for “if it's been a while and I come back, I know what's going on.” Give enough context to understand the current result and the exact next action without scrolling up. Name the subject, say what depends on the action and include a link when needed. “The sweep remains incomplete”, “see above” or a generic status does not tell the user what to do. The emoji language should make their part quick to find.

Carry the item forward only while it remains relevant and outstanding. Check for answers, actions or acknowledgement already given, including in Voice; an earlier post alone does not prove the user read it. Distinguish work the agent can continue from a real user decision or manual check. When nothing needs the user now, say so explicitly beside 🫵 and explain who has the next step. Do not invent an action to justify the marker. Check whether the title still has a genuine reader purpose and whether the completed chat can be unpinned under the cleanup rules; preserve explicit title choices and ongoing work.

A 🫵 title without this matching bottom cue, or a cue that leaves the user unable to tell what is outstanding, is a mismatch to correct before sending. This belongs in the current reply, not another chat or notification. User-requested — 2026-12-29.

## Checks

From this directory, run `node --test test-child-title.cjs` and `python3 -B test_voice_family.py`. Tests use synthetic identities and temporary state. [Recent choices](recent_emojis.py) and family assignments share locking and atomic replacement, with separate histories. Neither stores conversation text.
