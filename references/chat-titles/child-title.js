// Generated from the chat title source. Do not edit this distribution.
(function childTitle(input) {
  // The terms “robot” and “pointing at me” describe the audience, never job status.
  // This pure planner cannot create, rename, pin or message a chat.
  const {action, threadId, expected, manual} = input;
  const robot = '🤖', reader = '🫵';
  const usableBase = base => typeof base === 'string' && base.length > 0 &&
    !/[\s\p{Letter}\p{Number}🫵]/u.test(base) && !base.startsWith('🗣') &&
    (!base.endsWith(robot) || base === robot || base === '🔔🤖');
  if (manual) return {skip: 'manual'};
  if (action === 'create') {
    const {kind, audience, prefix, subject, suffix = ''} = input;
    if (['standalone', 'coordinator', 'reuse'].includes(kind)) return {skip: kind};
    const notice = ['notice', 'approval'].includes(kind);
    if (!notice && !['work', 'result'].includes(kind)) throw Error('Choose the child kind');
    const base = prefix?.trimEnd();
    if (!usableBase(base) || notice !== base.startsWith('🔔')) {
      throw Error('Supply the undecorated child prefix');
    }
    if (typeof subject !== 'string' || !subject.trim() || /[\r\n]/.test(subject) ||
        typeof suffix !== 'string' || /[\r\n]/.test(suffix) || (suffix && subject.endsWith(suffix))) {
      throw Error('Supply the plain subject and separate suffix once');
    }
    const forReader = notice || kind === 'result' || audience === 'reader';
    if (!forReader && audience !== 'automation') throw Error('Choose the intended audience');
    const marked = base + (forReader ? reader : robot);
    // A result chat is created to inform the user. An action can produce a result and stay 🤖.
    const handoff = forReader
      ? 'The user should read the result or act on it. Keep 🫵.'
      : 'Automation only. Keep 🤖 through normal success, including a result, link, commit or confirmation. ' +
        'Only if something materially changes and the user now needs to read or do something, ' +
        'switch just the final 🤖 to 🫵 on this same chat and verify it under ' +
        '$response-preferences → references/chat-titles/guide.md → Child audience. Keep 🫵 once set.';
    return {
      title: marked + ' ' + subject + suffix,
      handoff: 'Your assigned prefix is ' + marked + '. ' + handoff
    };
  }

  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(threadId || '')) {
    throw Error('Exact local child ID required');
  }
  const {read} = input;
  if (!read || read.isError) throw Error('Missing metadata');
  const data = read.structuredContent ?? (read.thread ? read :
    JSON.parse(read.content.find(part => part.type === 'text').text));
  // Some hosts return an abbreviated sidebar title even on a direct read.
  // Never write a preview back over a full subject or Voice suffix.
  const row = data.thread;
  if (row?.id !== threadId || row.hostId !== 'local' || row.kind !== 'codex' || typeof row.title !== 'string' ||
      !row.title.trim() || /(?:…|\.\.\.)$/.test(row.title) || /[\r\n]/.test(row.title)) throw Error('Unverified child metadata');
  if (action === 'verify') return {verified: row.title === expected};
  if (action !== 'promote') throw Error('Unknown title action');
  if (!['read', 'act'].includes(input.newNeed)) return {skip: 'no new need for the user'};
  const {assigned} = input;
  // Use the exact prefix from creation, not an emoji search: the subject may itself be 🤖.
  if (!assigned || !assigned.endsWith(robot) || assigned.startsWith('🔔') ||
      !usableBase(assigned.slice(0, -robot.length)) ||
      !row.title.startsWith(assigned + ' ')) return {skip: 'already marked or changed'};
  const title = assigned.slice(0, -robot.length) + reader + row.title.slice(assigned.length);
  return {before: row.title, setter: {source: 'codex', threadId, title}};
})
