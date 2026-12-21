import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {viewerIcon} from '../src/viewer-icons.js';

function boot(document, setup = () => {}) {
  const template=fs.readFileSync(new URL('../assets/viewer.html',import.meta.url),'utf8');
  const page=template.replace('__DOCUMENT__',JSON.stringify(document));
  const errors=[];const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',error=>errors.push(error.message));
  const dom=new JSDOM(page,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.invalid/viewer.html',virtualConsole,beforeParse(window){
    window.TextDecoder=TextDecoder;window.TextEncoder=TextEncoder;
    window.Range.prototype.getClientRects=()=>[];
    window.Range.prototype.getBoundingClientRect=()=>({top:0,left:0,right:0,bottom:0,width:0,height:0});
    window.HTMLElement.prototype.scrollIntoView=()=>{};
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    setup(window);
  }});
  return {dom,errors};
}

function choose(window,id,value) {
  const input=window.document.getElementById(id);
  input.value=value;
  input.dispatchEvent(new window.Event('change',{bubbles:true}));
}

test('VS Code settings survive reopening, preserve drafts, search, target and both panes',async()=>{
  const source='// ID 123\n{"field": "before"}';
  const {dom,errors}=boot({name:'example.json',source,line:2});
  const w=dom.window,d=w.document;
  const settle=()=>new Promise(resolve=>setTimeout(resolve,70));
  let saved;
  try {
    await settle();
    d.querySelector('[data-mode="split"]').click();
    await settle();
    const original=d.querySelector('#preview .cm-content');
    const editor=d.querySelector('#editor .cm-content');
    assert.ok(original);
    assert.equal(original.getAttribute('contenteditable'),'false');
    const colour=()=>[...editor.querySelectorAll('span')].find(el=>el.textContent==='// ID 123').style.color;
    assert.equal(colour(),'rgb(139, 148, 158)');
    d.querySelector('#search').click();
    for(const [name,value] of [['search','before'],['replace','draft']]){
      const input=d.querySelector('.cm-search input[name="'+name+'"]');
      input.value=value;input.dispatchEvent(new w.Event('change',{bubbles:true}));
    }
    const replaceAll=[...d.querySelectorAll('.cm-search button')].find(b=>b.textContent==='replace all');
    replaceAll.click();
    d.querySelector('#settings').click();
    assert.equal(d.activeElement.id,'appearance');
    choose(w,'appearance','light');
    choose(w,'code-theme','Dark+');
    await settle();
    assert.equal(d.documentElement.dataset.theme,'light');
    assert.equal(colour(),'rgb(106, 153, 85)');
    assert.equal(d.querySelector('#dirty').textContent,'Unsaved changes');
    assert.equal(d.querySelector('#preview .cm-content'),original);
    assert.equal(d.querySelector('#editor .cm-content'),editor);
    for (const pane of [original,editor]) assert.match(pane.querySelector('.cm-target-line').textContent,/draft/);
    assert.ok(d.querySelector('.cm-search'));
    d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    assert.equal(d.activeElement.id,'settings');
    assert.equal(d.querySelector('#preferences').hidden,true);
    editor.dispatchEvent(new w.KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,bubbles:true}));
    await settle();
    assert.match(original.textContent,/before/);
    assert.equal(d.querySelector('#dirty').textContent,'Snapshot');
    saved=Object.entries(w.localStorage);
    assert.equal(saved.length,1);
    assert.deepEqual(JSON.parse(saved[0][1]),{appearance:'light',code:'Dark+'});
    assert.deepEqual(errors,[]);
  } finally { w.close(); }
  const next=boot({name:'another.ts',source:'const item = 12;'},win=>win.localStorage.setItem(...saved[0]));
  try {
    const doc=next.dom.window.document;
    assert.equal(doc.querySelector('#code-theme').value,'Dark+');
    assert.equal(doc.documentElement.dataset.theme,'light');
    assert.equal(doc.querySelector('#editor').style.getPropertyValue('--code'),'#1E1E1E');
    choose(next.dom.window,'code-theme','original');
    assert.ok(doc.querySelector('.tok-keyword'));
    assert.equal(doc.querySelector('#editor').style.getPropertyValue('--code'),'');
    assert.deepEqual(next.errors,[]);
  } finally {next.dom.window.close();}
});

test('Markdown fences stay inert and selected across code theme changes with blocked storage',async()=>{
  const source=['# Example','```ts','const msg = "<img src=x onerror=alert(1)>";','```'].join('\n');
  const {dom,errors}=boot({name:'test.md',source,line:3},w=>{
    Object.defineProperty(w,'localStorage',{get(){throw new Error('unavailable');}});
  });
  try {
    await new Promise(resolve=>setTimeout(resolve,60));
    const d=dom.window.document;
    const block=d.querySelector('.code-block.selected code');
    assert.equal(block.querySelector('span').style.color,'rgb(255, 123, 114)');
    choose(dom.window,'code-theme','Dark+');
    assert.equal(block.querySelector('span').style.color,'rgb(86, 156, 214)');
    assert.match(d.querySelector('#preference-note').textContent,/only apply to this tab/);
    assert.equal(d.querySelector('.code-block.selected code'),block);
    assert.equal(block.textContent,source.split('\n')[2]+'\n');
    assert.equal(block.querySelector('img'),null);
    assert.deepEqual(errors,[]);
  } finally {dom.window.close();}
});

test('word wrap starts on and can be toggled across editor and preview modes',()=>{
  const source='A long paragraph '.repeat(40)+'\n  Indented text';
  const {dom,errors}=boot({name:'letter.txt',source});
  try {
    const {document}=dom.window;
    assert.equal(document.querySelector('#workspace').dataset.mode,'edit');
    const wrap=document.querySelector('#word-wrap');
    assert.equal(wrap.getAttribute('aria-pressed'),'true');
    assert.ok(document.querySelector('.cm-content.cm-lineWrapping'));
    document.querySelector('button[data-mode="preview"]').click();
    const preview=document.querySelector('#preview pre');
    assert.equal(preview.textContent,source);
    assert.equal(dom.window.getComputedStyle(preview).whiteSpace,'pre-wrap');
    wrap.click();
    assert.equal(wrap.getAttribute('aria-pressed'),'false');
    document.querySelector('button[data-mode="split"]').click();
    assert.equal(document.querySelector('.cm-content.cm-lineWrapping'),null);
    assert.equal(dom.window.getComputedStyle(document.querySelector('#preview pre')).whiteSpace,'pre');
    wrap.click();
    assert.ok(document.querySelector('.cm-content.cm-lineWrapping'));
    assert.equal(dom.window.getComputedStyle(document.querySelector('#preview pre')).whiteSpace,'pre-wrap');
    assert.equal(document.querySelector('#preview pre').textContent,source);
    assert.deepEqual(errors,[]);
  } finally {
    dom.window.close();
  }
});

test('the live header wraps the full path independently of editor word wrap',async()=>{
  const path='/projects/long path/'+ 'a'.repeat(140)+'/example.ts';
  const {dom,errors}=boot({source:'',live:true},window=>{
    window.history.replaceState(null,'','?doc=registered');
    window.fetch=async()=>({ok:true,status:200,json:async()=>({name:'example.ts',path,source:'one',revision:'one',images:{},links:{}})});
  });
  try{
    const d=dom.window.document;
    await new Promise(resolve=>setTimeout(resolve,100));
    const note=d.querySelector('#file-note');
    for(const wrap of [true,false]){
      if(!wrap)d.querySelector('#word-wrap').click();
      assert.equal(d.querySelector('#workspace').dataset.wordWrap,String(wrap));
      assert.equal(note.textContent,path);
      const style=dom.window.getComputedStyle(note);
      assert.equal(style.whiteSpace,'pre-wrap');
      assert.equal(style.overflowWrap,'anywhere');
      assert.notEqual(style.textOverflow,'ellipsis');
    }
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('whole-file skill view opens metadata without a highlight, while Go still selects line one',async()=>{
  const {dom,errors}=boot({source:'',live:true},window=>{
    window.history.replaceState(null,'','?doc=registered');
    window.fetch=async()=>({ok:true,status:200,json:async()=>({name:'SKILL.md',path:'/canonical/SKILL.md',source:'---\nname: example\ndescription: Example skill\n---\n\n# Example\n',revision:'one',images:{},links:{}})});
  });
  try{
    await new Promise(resolve=>setTimeout(resolve,100));const d=dom.window.document;
    assert.equal(d.querySelector('#preview details').open,true);
    assert.equal(d.querySelector('#preview .selected'),null);
    assert.equal(dom.window.location.hash,'');
    assert.equal(d.querySelector('#status').textContent,'File opened');
    d.querySelector('#line').value='1';d.querySelector('#jump-form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    assert.equal(dom.window.location.hash,'#L1');
    assert.equal(d.querySelector('#preview details.selected').open,true);
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('code range links mark every requested line and gutter through view changes, while Go selects one line',async()=>{
  const {dom,errors}=boot({name:'example.ts',source:'const one = 1;\nconst two = 2;\nconst three = 3;\nconst four = 4;\nconst five = 5;\n',images:{},links:{}},window=>{
    window.history.replaceState(null,'','#L2-L4');
  });
  try{
    await new Promise(resolve=>setTimeout(resolve,100));const d=dom.window.document;
    const lines=()=>Array.from(d.querySelectorAll('.cm-lineNumbers .cm-target-gutter'),element=>element.textContent);
    assert.deepEqual(lines(),['2','3','4']);
    assert.equal(d.querySelectorAll('.cm-target-line').length,3);
    d.querySelector('[data-mode="split"]').click();
    await new Promise(resolve=>setTimeout(resolve,80));
    assert.deepEqual(lines(),['2','3','4']);
    dom.window.location.hash='#L3-L5';
    await new Promise(resolve=>setTimeout(resolve,80));
    assert.deepEqual(lines(),['3','4','5']);
    d.querySelector('#line').value='1';d.querySelector('#jump-form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    await new Promise(resolve=>setTimeout(resolve,80));
    assert.deepEqual(lines(),['1']);
    assert.equal(dom.window.location.hash,'#L1');
    assert.equal(d.querySelector('#dirty').textContent,'Snapshot');
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('a live code range survives clean external refresh without changing the source',async()=>{
  let source='const a = 1;\nconst b = 2;\nconst c = 3;\n',revision='one';
  const {dom,errors}=boot({source:'',live:true},window=>{
    window.history.replaceState(null,'','?doc=registered#L2-L3');
    window.fetch=async()=>({ok:true,status:200,json:async()=>({name:'example.ts',path:'/canonical/example.ts',source,revision,images:{},links:{}})});
  });
  try{
    await new Promise(resolve=>setTimeout(resolve,100));const d=dom.window.document;
    source=source.replace('b = 2','b = 20');revision='two';
    dom.window.dispatchEvent(new dom.window.Event('focus'));
    await new Promise(resolve=>setTimeout(resolve,100));
    assert.deepEqual(Array.from(d.querySelectorAll('.cm-lineNumbers .cm-target-gutter'),element=>element.textContent),['2','3']);
    assert.match(d.querySelector('.cm-editor').textContent,/b = 20/);
    assert.equal(d.querySelector('#dirty').textContent,'Live file');
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('live source refreshes clean views and preserves unsaved edits on conflicts',async()=>{
  let disk='# First\n', revision='one', writes=0;
  const {dom}=boot({source:'',live:true},window=>{
    window.history.replaceState(null,'','?doc=registered#L1');
    window.fetch=async(url,options={})=>{
      if(options.method==='POST'){
        const payload=JSON.parse(options.body);
        if(payload.revision!==revision)return {ok:false,status:409,json:async()=>({error:'This file changed somewhere else.'})};
        disk=payload.source;revision='save-'+(++writes);
        return {ok:true,status:200,json:async()=>({revision})};
      }
      if(options.headers?.['If-None-Match']==='"'+revision+'"')return {status:304};
      return {ok:true,status:200,json:async()=>({source:disk,name:'live.md',path:'/canonical/live.md',revision,images:{},links:{}})};
    };
  });
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  try{
    await wait(200);const d=dom.window.document;
    assert.match(d.querySelector('#preview').textContent,/First/);
    assert.equal(d.querySelector('#dirty').textContent,'Live file');
    disk='# External\n';revision='two';dom.window.dispatchEvent(new dom.window.Event('focus'));await wait(200);
    assert.match(d.querySelector('#preview').textContent,/External/);
    d.querySelector('#search').click();
    for(const [name,value] of [['search','External'],['replace','Draft']]){
      const input=d.querySelector(`.cm-search input[name="${name}"]`);input.value=value;input.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    }
    [...d.querySelectorAll('.cm-search button')].find(b=>b.textContent==='replace all').click();await wait(220);
    disk='# Conflicting\n';revision='three';dom.window.dispatchEvent(new dom.window.Event('focus'));await wait(200);
    assert.match(d.querySelector('#preview').textContent,/Draft/);
    assert.match(d.querySelector('#status').textContent,/changed somewhere else/);
    d.querySelector('#save').click();await wait(100);
    assert.equal(writes,0);assert.equal(disk,'# Conflicting\n');
    assert.equal(d.querySelector('#dirty').textContent,'Unsaved changes');
  }finally{dom.window.close();}
});

test('a recovered unchanged live read clears its error without replacing a newer action status',async()=>{
  let mode='initial';
  const {dom,errors}=boot({source:'',live:true},window=>{
    window.history.replaceState(null,'','?doc=registered');
    window.fetch=async()=>{
      if(mode==='offline')throw TypeError('Failed to fetch');
      if(mode==='unchanged')return {status:304};
      return {ok:true,status:200,json:async()=>({source:'# Report\n\nDetails\n',name:'report.md',path:'/canonical/report.md',revision:'one',images:{},links:{}})};
    };
  });
  const refresh=async next=>{
    mode=next;dom.window.dispatchEvent(new dom.window.Event('focus'));
    await new Promise(resolve=>setTimeout(resolve,100));
  };
  try{
    await new Promise(resolve=>setTimeout(resolve,100));const d=dom.window.document;
    assert.equal(d.querySelector('#status').textContent,'File opened');
    await refresh('offline');
    assert.match(d.querySelector('#status').textContent,/Could not read the original file/);
    await refresh('unchanged');
    assert.equal(d.querySelector('#status').textContent,'File opened');
    await refresh('offline');
    d.querySelector('#line').value='3';
    d.querySelector('#jump-form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    const actionStatus=d.querySelector('#status').textContent;
    assert.doesNotMatch(actionStatus,/Could not read/);
    await refresh('unchanged');
    assert.equal(d.querySelector('#status').textContent,actionStatus);
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('bundled editor boots, changes views, jumps to line and opens search without a browser',async()=>{
  const {dom,errors}=boot({name:'example.md',source:'# Heading\n\n- first\n- second\n',line:4,images:{},links:{}});
  try {
    await new Promise(resolve=>setTimeout(resolve,100));
    const d=dom.window.document;
    assert.deepEqual(errors,[]);
    assert.equal(d.querySelector('#filename').textContent,'example.md');
    assert.equal(d.querySelector('.selected').textContent.trim(),'second');
    assert.equal(d.querySelector('#save').disabled,true);
    d.querySelector('button[data-mode="edit"]').click();
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.equal(d.querySelector('#workspace').dataset.mode,'edit');
    assert.ok(d.querySelector('.cm-editor .cm-content'));
    d.querySelector('#line').value='1';d.querySelector('#jump-form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    assert.equal(dom.window.location.hash,'#L1');
    d.querySelector('#search').click();assert.ok(d.querySelector('.cm-search'));
    assert.deepEqual(errors,[]);
  } finally {dom.window.close();}
});

test('opened-file editing saves the picked file, refuses external edits and preserves unsaved work',async()=>{
  let disk='# Original\n', writes=0, confirmations=0;
  const handle={
    async getFile(){const text=disk;return {name:'picked.md',size:text.length,arrayBuffer:async()=>new TextEncoder().encode(text).buffer};},
    async createWritable(){return {async write(text){disk=text;writes++;},async close(){},async abort(){}};}
  };
  const {dom,errors}=boot({name:'snapshot.md',source:'# Snapshot\n',line:1,images:{},links:{}},window=>{
    window.showOpenFilePicker=async()=>[handle];
    window.confirm=()=>{confirmations++;return false;};
  });
  const settle=()=>new Promise(resolve=>setTimeout(resolve,220));
  try{
    await settle();const d=dom.window.document;
    d.querySelector('#open').click();await settle();
    assert.equal(d.querySelector('#filename').textContent,'picked.md');
    assert.equal(d.querySelector('#dirty').textContent,'File opened');
    assert.equal(d.querySelector('#save').disabled,true);
    const replace=async(from,to)=>{
      d.querySelector('#search').click();
      for(const [name,value] of [['search',from],['replace',to]]){
        const input=d.querySelector(`.cm-search input[name="${name}"]`);input.value=value;
        input.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
      }
      [...d.querySelectorAll('.cm-search button')].find(b=>b.textContent==='replace all').click();await settle();
    };
    await replace('Original','Saved');
    assert.equal(d.querySelector('#dirty').textContent,'Unsaved changes');
    assert.equal(d.querySelector('#save').disabled,false);
    d.querySelector('#save').click();await settle();
    assert.equal(disk,'# Saved\n');assert.equal(writes,1);
    assert.equal(d.querySelector('#dirty').textContent,'File opened');
    assert.equal(d.querySelector('#save').disabled,true);
    await replace('Saved','My draft');disk='# Changed somewhere else\n';
    d.querySelector('#save').click();await settle();
    assert.match(d.querySelector('#status').textContent,/Failed to save.*changed somewhere else/);
    assert.equal(writes,1);assert.equal(disk,'# Changed somewhere else\n');
    assert.equal(d.querySelector('#dirty').textContent,'Unsaved changes');
    d.querySelector('#open').click();await settle();
    assert.equal(confirmations,1);assert.match(d.querySelector('#preview').textContent,/My draft/);
    const leaving=new dom.window.Event('beforeunload',{cancelable:true});dom.window.dispatchEvent(leaving);
    assert.equal(leaving.defaultPrevented,true);assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});

test('compact chrome keeps accessible names, theme toggle, save state and status messages',async()=>{
  const {dom,errors}=boot({name:'notes.md',source:'# Title\n\nBody text.\n',line:3,images:{},links:{}});
  try {
    await new Promise(resolve=>setTimeout(resolve,100));
    const d=dom.window.document, root=d.documentElement;
    assert.deepEqual(errors,[]);
    // Icon-only actions keep their names; the save tooltip explains why it is disabled.
    for (const [id,name] of [['search','Search'],['open','Open file'],['save','Save'],['download','Download copy'],['theme','Switch colour theme']]) assert.equal(d.getElementById(id).getAttribute('aria-label'),name);
    assert.match(d.querySelector('#save').title,/Open a file/);
    assert.equal(d.querySelector('#filename').title,'notes.md');
    assert.equal(d.querySelector('#dirty').textContent,'Snapshot');
    assert.equal(d.querySelector('#preview').getAttribute('tabindex'),'0');
    // Theme starts from the (stubbed, dark) system preference and flips explicitly.
    assert.equal(root.dataset.theme,'dark');
    d.querySelector('#theme').click();assert.equal(root.dataset.theme,'light');
    d.querySelector('#theme').click();assert.equal(root.dataset.theme,'dark');
    // The source target stays marked without tinting or animating the passage.
    assert.ok(d.querySelector('#preview .selected'));
    assert.equal(d.querySelector('#preview .pulse'),null);
    assert.equal(d.querySelector('.cm-lineNumbers .cm-target-gutter').textContent,'3');
    assert.match(d.querySelector('#status').textContent,/^Line 3/);
    // Three lines plus the trailing newline give CodeMirror four lines; out-of-range jumps report that bound.
    d.querySelector('#line').value='99';d.querySelector('#jump-form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    assert.equal(d.querySelector('#status').textContent,'Enter a line from 1 to 4.');
    assert.deepEqual(errors,[]);
  } finally {dom.window.close();}
});

test('saved Codex appearance overrides system mode and clears dark overrides on toggle',async()=>{
  const appearance={mode:'dark',dark:{surface:'#0f0f11',ink:'#e3e4e6',accent:'#606acc',contrast:50,ui:'Inter',codeThemeId:'linear'},light:{surface:'#ffffff',ink:'#0d0d0d',accent:'#0169cc',contrast:45}};
  const {dom,errors}=boot({name:'theme.md',source:'# Theme\n',line:1,images:{},links:{},appearance},w=>{
    w.matchMedia=()=>({matches:true,addEventListener(){}});
  });
  try {
    await new Promise(resolve=>setTimeout(resolve,100));
    const d=dom.window.document,root=d.documentElement;
    assert.equal(root.dataset.theme,'dark');
    assert.equal(root.style.getPropertyValue('--bg'),'#0f0f11');
    assert.equal(root.style.getPropertyValue('--accent'),'#606acc');
    assert.match(root.style.getPropertyValue('--ui'),/^Inter,/);
    d.querySelector('#theme').click();
    assert.equal(root.dataset.theme,'light');
    assert.equal(root.style.getPropertyValue('--bg'),'#ffffff');
    assert.equal(root.style.getPropertyValue('--accent'),'#0169cc');
    assert.equal(root.style.getPropertyValue('--ui'),'');
    d.querySelector('#theme').click();
    assert.equal(root.style.getPropertyValue('--bg'),'#0f0f11');
    assert.deepEqual(errors,[]);
  } finally {dom.window.close();}
});

test('system appearance follows changes until the reader chooses a theme',async()=>{
  let changed;
  const media={matches:false,addEventListener(type,fn){changed=fn;}};
  const {dom}=boot({name:'system.md',source:'# Theme\n',line:1,images:{},links:{},appearance:{mode:'system'}},w=>{w.matchMedia=()=>media;});
  try {
    await new Promise(resolve=>setTimeout(resolve,100));
    const d=dom.window.document,root=d.documentElement;
    assert.equal(root.dataset.theme,'dark');
    media.matches=true;changed();assert.equal(root.dataset.theme,'light');
    d.querySelector('#theme').click();assert.equal(root.dataset.theme,'dark');
    changed();assert.equal(root.dataset.theme,'dark');
  } finally {dom.window.close();}
});


test('snapshot and picked files show the icon for their viewer type', async () => {
  const {dom, errors} = boot({name: 'example.ts', source: 'const value = 1;', images: {}, links: {}}, window => {
    window.showOpenFilePicker = async () => [{getFile: async () => ({
      name: 'notes.md', size: 8, arrayBuffer: async () => new TextEncoder().encode('# Notes').buffer
    })}];
  });
  try {
    const document = dom.window.document;
    assert.equal(document.querySelector('#viewer-icon').href, viewerIcon('example.ts'));
    document.querySelector('#open').click();
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(document.querySelector('#viewer-icon').href, viewerIcon('notes.md'));
    assert.notEqual(viewerIcon('notes.md'), viewerIcon('example.ts'));
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('live refresh changes the viewer icon when the registered file type changes', async () => {
  let name = 'notes.md';
  const {dom, errors} = boot({source: '', live: true}, window => {
    window.history.replaceState(null, '', '?doc=registered');
    window.fetch = async () => ({ok: true, status: 200, json: async () => ({
      name, path: '/canonical/' + name, source: 'Example', revision: name, images: {}, links: {}
    })});
  });
  try {
    await new Promise(resolve => setTimeout(resolve, 100));
    const document = dom.window.document;
    assert.equal(document.querySelector('#viewer-icon').href, viewerIcon('notes.md'));
    name = 'example.py';
    dom.window.dispatchEvent(new dom.window.Event('focus'));
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(document.querySelector('#viewer-icon').href, viewerIcon('example.py'));
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});
