// Exercise the public conversation demo, including navigation, formatting and source-file links.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
function demo(mobile=false,projectFetch){
 const dom=new JSDOM(readFileSync('docs/index.html','utf8'),{url:'https://example.test/',runScripts:'outside-only'});
 dom.window.fetch=projectFetch||(()=>Promise.resolve({ok:true,json:()=>Promise.resolve([{name:'Agent Flow',url:'https://ethansk.github.io/AgentFlow/'},{name:'Agentic Mouse',url:'https://ethansk.github.io/agentic-mouse/'}])}));
 const queries=new Map();dom.window.matchMedia=q=>{
  if(!queries.has(q))queries.set(q,{matches:/(900|1150)px/.test(q)&&mobile,listeners:[],addEventListener(_,fn){this.listeners.push(fn);}});
  return queries.get(q);
 };
 dom.changeMedia=(query,matches)=>{const media=dom.window.matchMedia(query);media.matches=matches;media.listeners.forEach(fn=>fn({matches}));};
 dom.window.HTMLElement.prototype.scrollIntoView=function(){};
 const style=dom.window.document.createElement('style');style.textContent=readFileSync('docs/styles.css','utf8')+'\n'+readFileSync('docs/window.css','utf8');dom.window.document.head.append(style);
 dom.window.eval(readFileSync('docs/site.js','utf8'));
 dom.window.eval(readFileSync('docs/window.js','utf8'));
 return dom;
}
test('the first useful cue can be the opening answer or follow a plain lead-in',()=>{
 const dom=demo(),d=dom.window.document;
 try {
  // Ethan skims for meaning. The position of the first word alone does not earn emphasis.
  for(const [question,cue] of [
   ['home-latex','No'],
   ['home-unknown','Not yet'],
   ['desk-u1','Yes'],
   ['home-underline','Yes, if the cues include the result and its limits'],
  ]){
   const answer=d.querySelector('#'+question+' ~ .assistant [data-kind="answer"]');
   assert.ok(answer,question);
   const first=answer.querySelector('u');
   assert.equal(first.textContent,cue,question);
   assert.ok(answer.textContent.replace(/^⮑\s*/,'').startsWith(cue),question);
  }
  const plan=d.querySelector('#home-plan + .assistant [data-kind="answer"]');
  const cue=plan.querySelector('u');
  assert.equal(cue.textContent,'check written delivery separately from speech');
  assert.equal(cue.previousSibling.nodeType,dom.window.Node.TEXT_NODE);
  assert.equal(cue.previousSibling.textContent.trim(),'I’d');
 } finally {dom.window.close();}
});
test('conversation navigation, meanings and focus filters preserve the reply',()=>{
 const dom=demo(),d=dom.window.document;
 const link=d.querySelector('[data-chat="backup"]');link.click();
 assert(d.querySelector('#backup').classList.contains('active'));
 d.querySelector('[data-focus="problem"]').click();
 assert(d.querySelector('#backup [data-kind="answer"]').classList.contains('dim'));
 assert(!d.querySelector('#backup [data-kind="problem"]').classList.contains('dim'));
 const bug=[...d.querySelectorAll('#backup .mk')].find(b=>b.textContent==='🐞');bug.focus();bug.click();
 assert.equal(d.querySelector('#mk-name').textContent,'Actual bug');
 assert(!d.querySelector('#app').classList.contains('pane-open'));
 d.querySelector('.marker-popover button').click();assert.equal(d.activeElement,bug);
 dom.window.close();
});
test('mobile pane isolates background and Escape restores the opener',()=>{
 const dom=demo(true),d=dom.window.document;
 const a=d.querySelector('[data-pane="colours"]');a.focus();a.click();
 assert.equal(d.querySelector('#thread').inert,true);
 d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape'}));
 assert.equal(d.querySelector('#thread').inert,false);assert.equal(d.activeElement,a);
 dom.window.close();
});
test('switching a viewed document requires confirmation; reopening it keeps edits',()=>{
 const dom=demo(),d=dom.window.document;
 const a=d.querySelector('a[data-file]');a.click();
 const frame=d.querySelector('#frame'),src=frame.getAttribute('src');
 dom.window.confirm=()=>{throw Error('Same document must not prompt');};a.click();assert.equal(frame.getAttribute('src'),src);
 dom.window.confirm=()=>false;
 d.querySelector('.message-context[data-file]').click();assert.equal(frame.getAttribute('src'),src);
 dom.window.close();
});
test('the demo preserves the approved marker vocabulary and efficient section placement',()=>{
 const dom=demo(),d=dom.window.document;
 const expected=['🧪','🛠️','⮑','✅','❌','👀','🐌','🐞','ⓘ','🫵','🤨','⚠️','❓','💡','⚖️','⛔❗','🧠','➕➕❗','🖥️','👉','🖥️🫵'];
 assert.deepEqual(new Set([...d.querySelectorAll('.conversation .mk,.glossary .mk')].map(x=>x.textContent)),new Set(expected));
 for(const b of d.querySelectorAll('.conversation .mk')){
   if(b.textContent!=='👉')assert.equal(b.parentElement.firstElementChild,b,'Marker precedes the section text');
   assert(!b.closest('blockquote'),'The answer marker must be outside the question quote');
   if(b.parentElement.classList.contains('sec'))assert(b.parentElement.children.length>2,'A single statement keeps its marker inline');
 }
 for(const p of d.querySelectorAll('[data-kind="answer"]')){
   assert(p.previousElementSibling.matches('blockquote.quote'));
   assert.equal(p.tagName,'P','The opening answer stays beside the return arrow');
   assert(p.textContent.replace('⮑','').trim(),'The arrow must have an opening answer');
 }
 dom.window.close();
});
test('skill names remain magenta serif with a separate working HTML link',()=>{
 const dom=demo(),d=dom.window.document;
 for(const name of d.querySelectorAll('.conversation .skill')){
   const style=dom.window.getComputedStyle(name);assert.equal(style.color,'var(--magenta)');assert.equal(dom.window.getComputedStyle(d.documentElement).getPropertyValue('--magenta'),'#ff00ff');assert.match(style.fontFamily,/Georgia/);
   const link=name.nextElementSibling;assert.equal(link.textContent,'↗');assert.equal(link.tagName,'A');assert.match(link.getAttribute('href'),/^\.\/skill\.html\?v=/);
   assert(readFileSync('docs/skill.html','utf8').includes('Response Preferences'));
 }
 const colours={red:'#ef4444',green:'#22c55e',orange:'#fb923c',cyan:'#67e8f9'};
 // JSDOM exposes CSS variables rather than resolving them into RGB. Verify both layers.
 for(const [name,colour] of Object.entries(colours)){
   assert.equal(dom.window.getComputedStyle(d.querySelector('.c-'+name)).color,'var(--'+name+')');
   assert.equal(dom.window.getComputedStyle(d.documentElement).getPropertyValue('--'+name),colour);
 }
 dom.window.close();
});

test('working markers use text size while final markers stay enlarged',()=>{
 const dom=demo(),d=dom.window.document,style=el=>dom.window.getComputedStyle(el);
 const working=[...d.querySelectorAll('.msg.assistant:not(.final) .mk')];
 assert(working.some(el=>el.textContent==='🧠'),'Show the small skill announcement too');
 for(const marker of working){assert.equal(style(marker).fontSize,style(marker.parentElement).fontSize);assert.equal(style(marker).verticalAlign,'baseline');}
 for(const marker of d.querySelectorAll('.msg.assistant.final .mk'))assert.equal(style(marker).fontSize,'32px');
 assert(d.querySelector('#format').textContent.includes('Working messages use small markers'));
 assert(d.querySelector('#format').textContent.includes('A direct answer to you stays large'));
 dom.window.close();
});

test('a direct answer stays large in a working update',()=>{
 const dom=demo(),d=dom.window.document,style=el=>dom.window.getComputedStyle(el);
 const working=d.querySelector('.msg.assistant:not(.final)');
 const answer=d.createElement('p');answer.dataset.kind='answer';
 answer.innerHTML='<button type="button" class="mk">⮑</button>Yes, the export is fixed.';
 working.append(answer);
 assert.equal(style(answer.querySelector('.mk')).fontSize,'32px');
 assert.notEqual(style(answer.querySelector('.mk')).verticalAlign,'baseline');
 dom.window.close();
});

test('scanning cues preserve qualifications, colours, quotations and real links',()=>{
 const dom=demo(),d=dom.window.document;
 assert.equal(d.querySelectorAll('.quote u,.user u,code u,a u,u a,u code').length,0);
 for(const colour of ['c-cyan','c-green','c-orange','c-red'])assert(d.querySelector('.conversation .'+colour+' u'),'Each colour also demonstrates scanning cues');
 const cues=[...d.querySelectorAll('.conversation .assistant u')].map(x=>x.textContent);
 for(const clue of ['The backup was packed but not uploaded','no off-site copy from tonight','after restarting the app','cannot guarantee that a model always follows them'])assert(cues.includes(clue),'Retain decisive qualification: '+clue);
 const u=d.querySelector('.conversation .assistant u');
 assert.equal(dom.window.getComputedStyle(u).textDecorationLine,'underline');
 assert.equal(u.closest('a'),null,'Underlines do not invent links');
 dom.window.close();
});

test('full annotation context and short question share one quote before the answer',()=>{
 const dom=demo(),d=dom.window.document;
 const full=[...d.querySelectorAll('#format .annotation-context')].find(x=>x.textContent.includes('An earlier reply claimed'));
 assert(full.textContent.includes('In response to:'));
 assert(full.textContent.includes('An earlier reply claimed that the full annotation replaces the short question.'));
 assert(!full.textContent.includes('Problem at hand:'));
 const paragraphs=full.querySelectorAll(':scope > p');
 assert.equal(paragraphs.length,2);
 assert(paragraphs[1].querySelector('.rainbow-quote'));
 assert.equal(full.querySelectorAll('blockquote,a').length,0);
 assert(full.nextElementSibling.matches('p[data-kind="answer"]'));
 dom.window.close();
});

test('automated results stay uncoloured and manual success uses the computer marker',()=>{
 const dom=demo(),d=dom.window.document;
 const answer=d.querySelector('#export .final p[data-kind="answer"]');
 assert.equal(answer.firstElementChild.textContent,'⮑');
 assert(answer.querySelector('.c-cyan u').textContent.includes('export keeps every final frame'));
 assert(!answer.querySelector('.c-green'));
 assert(!answer.querySelector('.c-cyan').textContent.includes('restart'));
 const automated=d.querySelector('#export p[data-kind="test"]');
 assert(!automated.querySelector('.c-green'));
 const manual=d.querySelector('.manual-check');
 assert.equal(manual.querySelector('.mk').textContent,'🖥️');
 assert(manual.querySelector('.c-green').textContent.includes('manual playback check'));
 manual.querySelector('.mk').click();assert.equal(d.querySelector('#mk-name').textContent,'Computer Use');
 dom.window.close();
});

test('only final example replies have attention fingers; automatic footers stay disabled',()=>{
 const dom=demo();
 for(const msg of dom.window.document.querySelectorAll('.msg.assistant')){
  const hasFinger=[...msg.querySelectorAll('.mk')].some(m=>['👉','🫵','🖥️🫵'].includes(m.textContent));
  assert.equal(hasFinger,msg.classList.contains('final')&&!msg.classList.contains('brief-reply'));
  assert.equal(msg.querySelectorAll('.topic-reminder').length,0);
  assert.equal(msg.querySelectorAll('.question-coverage').length,0);
 }
 dom.window.close();
});

test('window search, menu dismissal and agent handoff preserve local content',async()=>{
 const dom=demo(),d=dom.window.document;
 d.querySelector('.search-examples').click();
 const input=d.querySelector('#example-search');input.value='backup';input.dispatchEvent(new dom.window.Event('input'));
 assert.equal(d.querySelectorAll('.search-results button').length,1);
 d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape'}));
 assert.equal(d.querySelector('.window-popover'),null);assert.equal(d.activeElement,d.querySelector('.search-examples'));
 let copied;Object.defineProperty(dom.window.navigator,'clipboard',{value:{writeText:async text=>{copied=text;}}});
 const count=d.querySelectorAll('.conversation .msg').length;const draft=d.querySelector('#demo-draft');draft.value='Can I change the cyan?';d.querySelector('.demo-composer').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));await new Promise(resolve=>setTimeout(resolve,0));
 assert(copied.includes('https://github.com/EthanSK/response-preferences'));assert(copied.endsWith('My question: Can I change the cyan?'));
 assert.equal(draft.value,'Can I change the cyan?');assert.equal(d.querySelectorAll('.conversation .msg').length,count);
 assert.match(d.querySelector('#local-status').textContent,/Paste into your agent task/);dom.window.close();
});

test('traffic lights preserve the page, restore focus and expand reversibly',()=>{
 const dom=demo(),d=dom.window.document,app=d.querySelector('#app');
 assert.equal(d.querySelector('.workspace-pill'),null);assert.equal(d.querySelectorAll('.traffic').length,3);
 d.querySelector('#demo-draft').value='Keep my question';
 for(const name of ['close-window','minimise-window']){
  const control=d.querySelector('.'+name);control.click();assert.equal(app.hidden,true);
  assert.equal(dom.window.getComputedStyle(app).display,'none');
  assert.equal(d.querySelector('.restore-preview').hidden,false);
  d.querySelector('.restore-preview button').click();assert.equal(app.hidden,false);
  assert.equal(d.activeElement,control);assert.equal(d.querySelector('#demo-draft').value,'Keep my question');
 }
 const expand=d.querySelector('.expand-window');expand.click();assert(d.body.classList.contains('demo-expanded'));assert.equal(expand.getAttribute('aria-pressed'),'true');
 expand.click();assert(!d.body.classList.contains('demo-expanded'));dom.window.close();
});

test('installation controls copy their exact visible instructions and preserve failure recovery',async()=>{
 const dom=demo(),d=dom.window.document;let copied;
 Object.defineProperty(dom.window.navigator,'clipboard',{value:{writeText:async text=>{copied=text;}}});
 for(const control of d.querySelectorAll('[data-copy-source]')){
  control.click();await Promise.resolve();
  assert.equal(copied,d.getElementById(control.dataset.copySource).textContent);
 }
 assert.equal(d.querySelector('#setup-prompt').textContent.trim(),readFileSync('docs/install-prompt.txt','utf8').trim());
 const style=dom.window.getComputedStyle(d.querySelector('#setup .primary-action'));
 assert.equal(style.color,'rgb(25, 25, 25)');assert.equal(style.backgroundColor,'rgb(229, 229, 231)');
 assert(d.querySelector('#setup-prompt').textContent.includes('preserve any local changes'));
 assert(d.querySelector('#setup-prompt').textContent.includes('Ask me before installing any future skill updates'));
 dom.window.navigator.clipboard.writeText=async()=>{throw Error('Clipboard denied');};
 const control=d.querySelector('[data-copy-source="setup-prompt"]');control.click();await new Promise(resolve=>setTimeout(resolve,0));
 assert.match(control.parentElement.querySelector('.copy-feedback').textContent,/Select the text/);
 assert.equal(dom.window.getSelection().toString(),d.querySelector('#setup-prompt').textContent);dom.window.close();
});

test('compact layouts dismiss the details card on resize and after choosing a destination',()=>{
 const dom=demo(),d=dom.window.document,card=d.querySelector('.details-card');assert.equal(card.hidden,false);
 dom.changeMedia('(max-width: 1150px)',true);assert.equal(card.hidden,true);assert(!d.querySelector('#app').classList.contains('details-open'));
 d.querySelector('.toggle-details').click();assert.equal(card.hidden,false);card.querySelector('a').click();assert.equal(card.hidden,true);dom.window.close();
});

test('the welcome route leads through all conversations including the separator and returns from install details',()=>{
 const dom=demo(),d=dom.window.document;assert.equal(d.querySelector('.conversation.active').id,'welcome');
 assert.equal(d.querySelectorAll('.chat-list [data-chat]').length,8);
 for(const link of d.querySelectorAll('.chat-list [data-chat]'))assert(d.getElementById(link.dataset.chat));
 d.querySelector('[data-chat="separator"]').click();assert.equal(d.querySelector('.conversation.active').id,'separator');
 assert.equal(d.querySelector('[data-chat="separator"]').getAttribute('aria-current'),'page');
 assert.match(d.querySelector('#separator').textContent,/ordinary chat/);
 d.querySelector('[data-pane="install"]').click();assert(d.querySelector('#app').classList.contains('pane-open'));
 d.querySelector('[data-chat="setup"]').click();assert.equal(d.querySelector('.conversation.active').id,'setup');assert(!d.querySelector('#app').classList.contains('pane-open'));
 assert.equal(d.querySelectorAll('.glossary .mk').length,20);assert.match(d.querySelector('#markers-h').textContent,/Twenty/);dom.window.close();
});
test('mobile sidebar and editor isolate the background and restore it',async()=>{
 const dom=demo(true),d=dom.window.document;
 d.querySelector('.header-sidebar').click();await Promise.resolve();assert.equal(d.querySelector('#thread').inert,true);
 d.querySelector('.collapse-side').click();await Promise.resolve();assert.equal(d.querySelector('#thread').inert,false);
 d.querySelector('[data-pane="editor"]').click();await Promise.resolve();assert.equal(d.querySelector('#thread').inert,true);assert.equal(d.querySelector('#sidebar').inert,true);
 d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape'}));await Promise.resolve();assert.equal(d.querySelector('#thread').inert,false);dom.window.close();
});

test('example replies omit automatic topic reminders and preserve grouped answers',()=>{
 const dom=demo(),d=dom.window.document;
 assert.equal(d.querySelectorAll('.topic-reminder,.question-coverage').length,0);
 const shared=d.querySelector('#setup-u3').nextElementSibling;
 assert.deepEqual([...shared.querySelectorAll('.rainbow-quote')].map(i=>i.textContent),['Can I change the style?','Will it update itself?']);
 assert.equal(shared.querySelector('.question-coverage'),null);
 assert.equal(shared.querySelectorAll('[data-kind="answer"]').length,2);
 assert.equal(shared.querySelectorAll('.reply-inline').length,0);
 dom.window.close();
});

test('the home reply stays focused while detailed examples remain available',()=>{
 const dom=demo(),d=dom.window.document,home=d.querySelector('#welcome'),first=home.querySelector('.final');
 assert(first.textContent.includes('The important points are underlined'));
 assert.equal(first.querySelector('.rainbow-quote').textContent,'What does this skill actually do to your replies?');
 assert.equal(first.querySelectorAll('.mk').length,2);
 assert(!first.querySelector('table,.notification-example,.welcome-marker-range'));
 assert(!first.querySelector('.assistant:not(.final)'));
 assert(home.querySelector('.assistant:not(.final)'));
 const groups=[...home.querySelectorAll('.example-group h3')].map(x=>x.textContent);
 assert.equal(groups[0],'Reading the Reply');
 assert.equal(groups.at(-1),'Deeper Details and Handoffs');
 assert(home.querySelectorAll('.final').length>=18);
 assert(home.querySelector('#home-saved'));assert(home.querySelector('#home-batching'));
 assert(!home.querySelector('.conversation'),'The gallery stays in one scrollable conversation');
 assert(d.querySelector('#markers .glossary'));
 const manualPair=home.querySelector('#home-user-check').nextElementSibling.querySelector('[data-kind="action"] .mk');
 manualPair.click();assert.equal(d.querySelector('#mk-name').textContent,'Manual checks for you');
 assert.match(d.querySelector('.marker-popover').textContent,/does not claim that the agent ran/);
 d.querySelector('.marker-popover button').click();
 const failure=[...d.querySelectorAll('#backup .mk')].find(x=>x.textContent==='❌');failure.click();
 assert.equal(d.querySelector('#mk-name').textContent,'Failure');assert(!d.querySelector('#app').classList.contains('pane-open'));assert.equal(d.querySelector('.marker-popover').getAttribute('aria-label'),'Failure');
 dom.window.close();
});

test('marker popovers toggle, dismiss with Escape and preserve the open document pane',()=>{
 const dom=demo(),d=dom.window.document,button=d.querySelector('#welcome [data-kind="answer"] .mk');
 const classes=d.querySelector('#app').className;button.click();assert.equal(d.querySelector('#app').className,classes);assert(d.querySelector('.marker-popover'));
 button.click();assert(!d.querySelector('.marker-popover'));
 button.click();d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert(!d.querySelector('.marker-popover'));assert.equal(d.activeElement,button);
 d.querySelector('[data-pane="editor"]').click();button.click();d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert(d.querySelector('#app').classList.contains('pane-open'));
 button.click();dom.window.dispatchEvent(new dom.window.Event('resize'));assert(d.querySelector('.marker-popover'));
 d.body.dispatchEvent(new dom.window.Event('pointerdown',{bubbles:true}));assert(!d.querySelector('.marker-popover'));
 assert(!d.querySelector('#side-nav').textContent.includes('Full skill text'));
 dom.window.close();
});


test('planning and brainstorming share a working marker, explanation and filter',()=>{
 const dom=demo(),d=dom.window.document,example=d.querySelector('#format .sec[data-kind="plan"]');
 example.querySelector('.mk').click();
 assert.equal(d.querySelector('#mk-name').textContent,'Planning and brainstorming');
 assert.match(d.querySelector('.marker-popover').textContent,/Planned or proposed work/);
 d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 d.querySelector('[data-focus="plan"]').click();
 assert(!example.classList.contains('dim'));
 assert(d.querySelector('#export [data-kind="success"]').classList.contains('dim'));
 assert(d.querySelector('#format .sec[data-kind="plan"] .mk'));
 dom.window.close();
});

test('every added-beyond-request item starts with its score out of ten',()=>{
 const dom=demo(),d=dom.window.document,marker=[...d.querySelectorAll('.conversation .sec > .mk')].find(x=>x.textContent==='➕➕❗');
 const items=[...marker.parentElement.querySelectorAll('p')].filter(p=>!p.querySelector('strong'));
 assert(items.length);
 for(const item of items)assert.match(item.textContent,/^\((?:[1-9]|10)\/10\) /);
 marker.click();
 assert.equal(d.querySelector('#mk-name').textContent,'Added beyond your request');
 assert.match(d.querySelector('.marker-popover').textContent,/score out of ten/);
 dom.window.close();
});


test('test information uses the test marker without implying success or hiding limits',()=>{
 const dom=demo(),d=dom.window.document,example=d.querySelector('#export .final [data-kind="test"]');
 assert.match(example.textContent,/finished.*correct final segment/);
 assert(!example.querySelector('[class^="c-"]'));
 example.querySelector('.mk').click();
 assert.equal(d.querySelector('#mk-name').textContent,'Tests');
 assert.match(d.querySelector('.marker-popover').textContent,/coverage, progress and results/);
 d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 d.querySelector('[data-focus="test"]').click();
 assert(!example.classList.contains('dim'));
 assert(d.querySelector('#welcome [data-kind="info"]').classList.contains('dim'));
 assert.equal(d.querySelector('#export .assistant:not(.final) [data-kind="test"] .mk').textContent,'🧪');
 assert.equal(d.querySelector('#export .final [data-kind="test"] .mk').textContent,'🧪');
 assert.equal(d.querySelector('#backup [data-kind="problem"]:has(code) .mk').textContent,'🐞');
 dom.window.close();
});


test('rainbow reminders exclude demo navigation and preserve descriptive context',()=>{
 const dom=demo(),d=dom.window.document;
 for(const quote of d.querySelectorAll('blockquote.quote')){
   const rainbow=quote.querySelector('.rainbow-quote');assert(rainbow);
   const context=quote;
   assert(context.matches('.annotation-context'),'Context and rainbow question share one quote');
   assert(quote.querySelectorAll(':scope > p').length>=2,'Preserve multi-paragraph source context inside the same quote');
   assert.equal(quote.querySelectorAll('blockquote').length,0,'No nested quote creates a second vertical line');
   assert(quote.firstElementChild.textContent.startsWith('In response to:'));
   const content=[...quote.children].filter(p=>!p.classList.contains('preview'));
   assert(content.at(-1).contains(rainbow),'The question follows its context; preserve the optional preview note');
   assert.equal(quote.querySelectorAll('.rainbow-quote').length,1,'Distinct asks keep separate quote blocks');
   assert.match(context.textContent,/In response to:\s+\S/);
   assert(!context.textContent.includes('Problem at hand:'),'Keep the current In response to label for descriptive context');
   assert(!rainbow.querySelector('a,u'),'Links and underlines stay outside the rainbow');
   assert.equal(rainbow.querySelectorAll('.rq-chunk').length>0,true);
   assert([...rainbow.querySelectorAll('.rq-chunk')].every(x=>x.textContent.length<=24));
   assert(rainbow.textContent.length<=80,'Rainbow reminder stays within the doubled excerpt limit');
   assert.equal(quote.querySelectorAll('a').length,0,'Do not append demo arrows to rainbow reminders');
 }
 assert.equal(d.querySelectorAll('.user .rainbow-quote,.preview .rainbow-quote,.topic-reminder .rainbow-quote').length,0);
 assert.equal(d.querySelectorAll('.answer-context').length,0,'Do not duplicate question links beside the answer');
 dom.window.close();
});

// A generated thumbnail must still reach the registered source-file link.
test('the formatting attachment opens its actual public context document',()=>{
 const dom=demo(),d=dom.window.document;
 d.querySelector('[data-chat="format"]').click();
 d.querySelector('.demo-attachment').click();
 assert(d.querySelector('#app').classList.contains('pane-open'));
 assert.match(d.querySelector('#frame').getAttribute('src'),/format-message\.html/);
 dom.window.close();
});

// Check the rendered demo structure, including old walkthroughs, not just the newest examples.
test('takeaway summaries and user actions close the main content',()=>{
 const dom=demo(),d=dom.window.document;
 let summaries=0,actions=0;
 for(const answer of d.querySelectorAll('.conversation [data-kind="answer"]')){
  assert.deepEqual([...answer.querySelectorAll('.mk')].map(x=>x.textContent),['⮑']);
 }
 for(const msg of d.querySelectorAll('.msg.assistant.final')){
  const children=[...msg.children],fingers=[...msg.querySelectorAll('.mk')].filter(x=>['👉','🫵','🖥️🫵'].includes(x.textContent));
  if(!fingers.length){assert(msg.classList.contains('brief-reply'),'Only the demonstrated brief answer omits a redundant takeaway');continue;}
  for(const finger of fingers){
   const section=finger.closest('p,.sec');
   if(finger.textContent==='👉'){
    summaries++;
    assert.equal(section.tagName,'P');
    assert(children[0].classList.contains('who'));
    for(const answer of msg.querySelectorAll('[data-kind="answer"]'))assert(children.indexOf(section)>children.indexOf(answer),'Takeaway follows the detailed answers');
    const following=children.slice(children.indexOf(section)+1);
    assert(!following.some(x=>x.matches('[data-kind],.sec,table,.quote')&&!x.textContent.startsWith('Models:')),'Takeaway closes the main content');
   }else{
    actions++;
    for(const answer of msg.querySelectorAll('[data-kind="answer"]'))assert(children.indexOf(section)>children.indexOf(answer),'User action follows the detailed answers');
    const following=children.slice(children.indexOf(section)+1);
    assert(!following.some(x=>x.matches('[data-kind],.sec,table,.quote')&&!x.textContent.startsWith('Models:')),'User action closes the main content');
   }
  }
 }
 assert(summaries>30,'Check the varied summaries across the conversation examples');
 assert(actions>0,'Keep examples of real next actions');
 dom.window.close();
});

// Variety should appear during the first few scrolls, on the subject the guide actually explains.
test('the homepage introduces different reply structures on preferences and the connected setup',()=>{
 const dom=demo(),d=dom.window.document,home=d.querySelector('#welcome');
 const early=[...home.querySelectorAll('.assistant.final')].slice(0,7);
 assert(early.some(x=>x.querySelector('table')),'Explain the status colours with a comparison');
 assert(early.some(x=>x.querySelector('ul')),'Show concise bullet points early');
 assert(early.some(x=>x.querySelector('pre code')),'Show the actual formatting syntax');
 assert(home.querySelector('#home-pause + .assistant [data-kind="caution"]'));
 assert(home.querySelector('.brief-reply')&&!home.querySelector('.brief-reply .mk + .mk'));
 assert(home.querySelector('a[href="https://ethansk.github.io/AgentFlow/"]'));
 assert(home.querySelector('a[href="https://ethansk.github.io/agentic-mouse/"]'));
 assert(!home.textContent.includes('save the album'),'Keep unrelated music-saving examples out of the introductory conversation');
 dom.window.close();
});

// Meaningful markers should appear while the introduction is still fresh, without changing the first reply.
test('information, caution and bug markers appear within the first four homepage replies',()=>{
 const dom=demo(),d=dom.window.document,early=[...d.querySelectorAll('#welcome .assistant.final')].slice(0,4);
 assert.equal(early[0].querySelectorAll('.mk').length,2);
 const symbols=new Set(early.flatMap(x=>[...x.querySelectorAll('.mk')].map(m=>m.textContent)));
 for(const symbol of ['ⓘ','⚠️','🐞'])assert(symbols.has(symbol),'Show the meaning early: '+symbol);
 dom.window.close();
});
// Ethan asked to see a reply with several answers and dividers by the third or fourth homepage reply (2026-11-01).
test('an early homepage reply separates several follow-ups with evenly spaced dividers',()=>{
 const dom=demo(),d=dom.window.document,style=el=>dom.window.getComputedStyle(el);
 const answersIn=msg=>[...msg.children].filter(x=>x.matches('[data-kind="answer"]'));
 const reply=[...d.querySelectorAll('#welcome .assistant.final')].slice(0,4).find(x=>answersIn(x).length>=3);
 assert(reply,'Show several separate answers by the fourth homepage reply');
 const children=[...reply.children],answers=answersIn(reply),dividers=children.filter(x=>x.matches('hr'));
 assert.equal(dividers.length,answers.length-1,'One divider between each pair of answer sections');
 assert(children.indexOf(dividers[0])>children.indexOf(answers[0]),'No divider before the first answer');
 for(const [index,answer] of answers.entries()){
  const question=answer.previousElementSibling,context=question;
  assert(question.querySelector('.rainbow-quote')&&context.matches('.annotation-context'),'Each answer keeps its own context and question');
  if(index)assert(context.previousElementSibling.matches('hr'),'A divider starts each later section, never inside one');
 }
 for(const hr of dividers){
  assert.equal(style(hr).marginTop,style(hr).marginBottom);
  assert(parseFloat(style(hr).marginTop)>=parseFloat(style(hr.previousElementSibling).marginBottom),'The collapsed gap above the divider matches the gap below it');
 }
 const user=reply.previousElementSibling;
 assert(user.matches('.msg.user')&&user.querySelectorAll('.user-selection').length>=2,'The follow-ups quote the earlier text they ask about');
 dom.window.close();
});
test('the separate setup conversation has a desk detour and live canonical project links',async()=>{
 const dom=demo(),d=dom.window.document;
 await new Promise(resolve=>setImmediate(resolve));
 d.querySelector('.chat-list [data-chat="ethan-setup"]').click();
 assert(d.querySelector('#ethan-setup').classList.contains('active'));
 assert(d.querySelector('.suggested-questions a[href="#ethan-setup"]'));
 assert(d.querySelector('.desk-easter-egg summary').textContent.includes('One more thing'));
 assert(d.querySelector('.desk-easter-egg a[href="https://ethansk.github.io/ethan-setup/"]'));
 const links=[...d.querySelectorAll('#setup-project-links a')];
 assert.deepEqual(links.map(x=>x.textContent),['Agent Flow','Agentic Mouse']);
 assert.equal(d.querySelector('#setup-project-status').hidden,true);
 dom.window.close();
});
test('an unavailable project directory keeps the setup destination accessible',async()=>{
 const dom=demo(false,()=>Promise.reject(new Error('offline'))),d=dom.window.document;
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(d.querySelector('#setup-project-status').hidden,false);
 assert.match(d.querySelector('#setup-project-status').textContent,/setup website has the full list/);
 assert(d.querySelector('#ethan-setup a[href="https://ethansk.github.io/ethan-setup/"]'));
 dom.window.close();
});

test('the shared footer survives rebuilding the demo composer',()=>{
 for(const mobile of [true,false]){
  const dom=demo(mobile), doc=dom.window.document;
  try {
   const nav=doc.querySelector('.composer-note nav[data-ethan-links]');
   assert.ok(nav.querySelector('template').content.querySelector('a [data-label]'));
   assert.ok(nav.querySelector('a[href]'));
   assert.equal(doc.querySelectorAll('script[src$="/agentic-system/footer.js"]').length,1);
  } finally { dom.window.close(); }
 }
});
