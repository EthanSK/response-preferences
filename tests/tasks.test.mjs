import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('task summary and earlier updates expand independently and restore without leaking evidence', async () => {
  const fragment = execFileSync('python3', ['-B', '-c', `
from scripts.tasks import update,history,fragment
rows=update([], [['pdf','open',0,'Earlier evidence','Report']], 'one','Example')
update(rows, [['pdf','done',9,'Four pages verified']], 'two','Example')
print(fragment(history(rows), 'Model: Other · high effort · Fast speed'))
`], {encoding:'utf8'});
  const saves = [];
  const dom = new JSDOM(fragment, {runScripts:'dangerously', beforeParse(window) {
    window.openai = {setWidgetState: async state => saves.push(state)};
  }});
  const {document} = dom.window;
  const root = document.querySelector('details');
  const history = root.querySelector('details');
  assert.equal(root.open, false);
  const summary = root.querySelector(':scope > summary');
  assert.equal(summary.querySelector('.answer-model').textContent, 'Model: Other · high effort · Fast speed');
  assert.match(summary.querySelector('.task-count').textContent, /Tasks · 1 of 1 done/);
  assert.equal(document.querySelectorAll('.answer-model').length, 1);
  const click = async element => {
    element.click();
    await new Promise(resolve => setTimeout(resolve, 5));
  };
  await click(root.querySelector('summary strong'));
  assert(root.open && !history.open);
  assert.match(root.querySelector('small').textContent,/👍 ✅ I, Example,/);
  await click(history.querySelector('summary'));
  assert(history.open && root.open);
  assert.match(history.textContent,/Earlier evidence/);
  assert.deepEqual(JSON.parse(JSON.stringify(saves.at(-1))),{
    modelContent:null, privateContent:{expanded:['reply-tasks','history-pdf']}
  });
  await click(root.querySelector('summary'));
  assert(!root.open);
  dom.window.dispatchEvent(new dom.window.CustomEvent('openai:set_globals',{
    detail:{globals:{widgetState:saves[1]}}
  }));
  assert(root.open && history.open);
  assert.equal(saves.length,3);
  dom.window.close();
});

test('public task example opens without a script or real chat history',()=>{
  const dom=new JSDOM(readFileSync('docs/index.html','utf8'));
  const summary=dom.window.document.querySelector('#reply-tasks > summary');
  assert.match(summary.textContent, /^Model: .* speed Tasks · 1 of 2 done/);
  summary.click();
  assert(summary.parentElement.open);
  assert.match(summary.parentElement.textContent,/Pending/);
  dom.window.close();
});
