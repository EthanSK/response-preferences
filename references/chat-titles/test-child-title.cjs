// Generated from the chat title source. Do not edit this distribution.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {spawnSync} = require('node:child_process');
const {randomUUID} = require('node:crypto');
const os = require('node:os');
const plan = vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'child-title.js'), 'utf8'), {});
const threadId = randomUUID();
const read = (title, overrides) => ({thread: {id:threadId, kind:'codex', hostId:'local', title, ...overrides}});
const create = options => plan({action:'create', kind:'work', subject:'Dinner', audience:'automation', ...options});
const promote = (assigned, metadata, extras) => plan({action:'promote', threadId, assigned, read:metadata, ...extras});
const verify = (expected, metadata) => plan({action:'verify', threadId, expected, read:metadata}).verified;

test('ordinary subject or inherited pair, no Voice ID, purpose travels with the first prompt', () => {
  for (const prefix of ['🍽️','🪄🖨️','👩🏿‍💻','🇬🇧','🤖']) {
    const auto = create({prefix});
    assert.equal(auto.title, prefix + '🤖 Dinner');
    assert.ok(auto.handoff.includes('$response-preferences → references/chat-titles/guide.md → Child audience'));
    assert.ok(auto.handoff.includes(prefix + '🤖'));
    assert.match(auto.handoff, /Automation.*same chat.*verify/);
    const reader = create({prefix, audience:'reader'});
    assert.equal(reader.title, prefix + '🫵 Dinner');
    assert.match(reader.handoff, /The user should read/);
    assert.equal(promote(prefix+'🤖',read(auto.title),{newNeed:'read'}).setter.title, reader.title);
  }
});

test('action-only children stay automated through routine success unless a real new need arises', () => {
  for (const [prefix, suffix] of [['📚', ''], ['📚🗣️🈴', ' (from voice)']]) {
    const made = create({prefix, subject:'Add a note', suffix});
    const assigned = prefix+'🤖';
    assert.equal(made.title,assigned+' Add a note'+suffix);
    assert.match(made.handoff,/Keep 🤖 through normal success.*result, link, commit or confirmation/);
    assert.match(made.handoff,/materially changes and the user now needs to read or do something/);
    const current = read(made.title);
    for (const newNeed of [undefined,'result','published link','commit','confirmation','might read']) {
      const unchanged = promote(assigned,current,{newNeed});
      assert.ok(unchanged.skip);
      assert.equal(unchanged.setter,undefined);
    }
    for (const newNeed of ['read','act']) {
      const changed = promote(assigned,current,{newNeed});
      assert.equal(changed.setter.title,prefix+'🫵 Add a note'+suffix);
      assert.equal(changed.setter.threadId,threadId);
    }
  }
});

test('every active ID is one emoji and survives a change of audience', () => {
  const palette = spawnSync('python3',['-B','-c','from voice_family import ROTATION; print(" ".join(ROTATION))'],
    {cwd:__dirname, encoding:'utf8'});
  assert.equal(palette.status,0,palette.stderr);
  for (const symbol of palette.stdout.trim().split(' ')) {
    assert.match(symbol, /^(?:\p{Emoji_Presentation}|\p{Emoji}\uFE0F)$/u);
    const prefix = '🍽️🗣️'+symbol;
    const auto = create({prefix, suffix:' (from voice)'});
    const update = promote(prefix+'🤖',read(auto.title),{newNeed:'read'});
    assert.equal(update.setter.title,prefix+'🫵 Dinner (from voice)');
  }
});

test('Voice family base feeds the same composer, siblings can have different audiences', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(),'child-title-'));
  try {
    const parent = randomUUID();
    for (const [topic, audience, marker] of [['🍽️','reader','🫵'], ['🥁','automation','🤖']]) {
      const result = spawnSync('python3',['-B',path.join(__dirname,'voice_family.py'),'child',
        '--coordinator-id',parent,'--parent-title','🗣️🈷️ Voice | Weekend','--topic',topic],
        {env:{...process.env,CODEX_HOME:home}, encoding:'utf8'});
      assert.equal(result.status,0,result.stderr);
      const base = JSON.parse(result.stdout);
      const made = create({...base, audience});
      assert.equal(made.title, topic+'🗣️🈷️'+marker+' Dinner (from voice)');
      assert.ok(made.handoff.includes(topic+'🗣️🈷️'+marker));
    }
  } finally { fs.rmSync(home, {recursive:true,force:true}); }
});

test('notices and approvals preserve bell and source, result titles always address the user', () => {
  for (const kind of ['notice','approval']) {
    for (const prefix of ['🔔☀️','🔔🤖','🔔','🔔🗣️']) {
      const subject = kind==='notice' ? 'Notification | Result' : 'Can I fix Lights?';
      const made = create({kind, prefix, subject});
      assert.equal(made.title,prefix+'🫵 '+subject);
      assert.match(made.handoff,/The user should read/);
    }
  }
  assert.equal(create({kind:'result',prefix:'💡'}).title,'💡🫵 Dinner');
});

test('use the original assignment on transfer, re-read, set exactly one field, verify full title', () => {
  const assigned = '🍽️🗣️☯️🤖';
  const body = ' Dinner  |  new 🤖 wording (from voice)';
  const row = read(assigned+body);
  const current = () => ({content:[{type:'text',text:JSON.stringify(row)}]});
  const proposed = promote(assigned,current(),{newNeed:'act'});
  assert.equal(verify(proposed.before,current()),true);
  assert.deepEqual({...proposed.setter},{threadId,source:'codex',title:'🍽️🗣️☯️🫵'+body});
  assert.equal(verify(proposed.setter.title,current()),false);
  row.thread.title = proposed.setter.title;
  assert.equal(verify(proposed.setter.title,{structuredContent:row}),true);
  assert.ok(promote(assigned,current(),{newNeed:'act'}).skip);
  assert.ok(promote('🍽️🗣️☯️🫵',current(),{newNeed:'act'}).skip);
});

test('no stale edit or cross-host write, ambiguous reads and mismatches fail closed', () => {
  const assigned = '🧰🤖', current = read(assigned+' Repair');
  const proposed = promote(assigned,current,{newNeed:'read'});
  assert.equal(verify(proposed.before,read('🧰🤖 New name')),false);
  for (const metadata of [read(assigned+' Long…'),read(assigned+' Long...'),read('x',{id:randomUUID()}),read('x',{hostId:'other'}),
      read('x',{kind:'chatgpt'}),read('x\ny'),{}, {isError:true,...current}]) {
    assert.throws(()=>promote(assigned,metadata,{newNeed:'read'}));
  }
  for (const title of ['🔔🧰🫵 Repair','🧰 Repair 🤖','🧰🤖🤖 Repair','🪄🤖 Repair','🗣️✦ Voice | Music']) {
    assert.ok(promote(assigned,read(title),{newNeed:'read'}).skip);
  }
  assert.ok(promote(assigned,current,{manual:true,newNeed:'read'}).skip);
});

test('skip non-children, never decorate an already marked prefix or copy it to the next child', () => {
  for (const kind of ['coordinator','reuse','standalone']) assert.ok(create({kind}).skip);
  assert.ok(create({manual:true}).skip);
  for (const prefix of ['🗣️✦','🔔🪄','🪄🗣️✦🫵','🪄🤖','🍽️🤖🫵']) assert.throws(()=>create({prefix}));
  assert.throws(()=>create({prefix:'🥁',audience:'done'}));
  assert.throws(()=>create({prefix:'🖥️',subject:'Setup (from voice)',suffix:' (from voice)'}));
});

test('a later project promotion overrides the original Voice assignment', () => {
  const standalone = read('🎹 Studio (from voice)');
  for (const audience of ['🤖', '🫵']) {
    const assigned = '🎹🗣️🈴' + audience;
    const old = assigned + ' Studio | MIDI (from voice)';
    assert.equal(verify(old, standalone), false);
    for (const newNeed of ['read', 'act']) {
      const result = promote(assigned, standalone, {newNeed});
      assert.ok(result.skip);
      assert.equal(result.setter, undefined);
    }
  }
  assert.equal(verify('🎹 Studio (from voice)', standalone), true);
});
