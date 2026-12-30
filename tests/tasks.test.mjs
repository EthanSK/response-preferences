import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('the single Tasks link opens the example in the side pane without expanding the reply', () => {
  const dom = new JSDOM(readFileSync('docs/index.html','utf8'), {
    url:'https://example.test/', runScripts:'outside-only'
  });
  const {document} = dom.window;
  dom.window.matchMedia = () => ({matches:false, addEventListener() {}});
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  dom.window.eval(readFileSync('docs/site.js','utf8'));
  const row = document.querySelector('#reply-tasks');
  assert.equal(row.querySelectorAll('a').length, 1);
  assert.equal(row.querySelector('details,summary'), null);
  assert.equal(row.closest('details'), null);
  assert.match(row.textContent, /^Model: .* speed · Tasks · 1 of 2 done · 1 remaining$/);
  assert.doesNotMatch(row.textContent, /printer|Export the report/);
  const link = row.querySelector('a');
  assert.equal(link.getAttribute('href'), './tasks.html');
  link.click();
  assert.equal(document.querySelector('#frame').getAttribute('src'), './tasks.html');
  const example = readFileSync('docs/tasks.html','utf8');
  assert.match(example, /Checked all four pages/);
  assert.match(example, /Waiting for the printer/);
  assert.doesNotMatch(example, /127\.0\.0\.1:\d+\/index\.html\?doc=|state\/response-tasks/);
  dom.window.close();
});
