// Compare the offline TextMate pipeline with VS Code syntax examples. GPT-6.3 Astra.
import test from 'node:test';
import assert from 'node:assert/strict';
import {codeTheme,themeNames} from '../src/syntax.js';

function tokens(theme,lang,source) {
  const scan=theme.tokenizer(lang), result=[];
  let state=null;
  for (const line of source.split('\n')) {
    state=scan(line,state,(a,b,style)=>result.push([line.slice(a,b),style]));
  }
  return new Map(result);
}

test('Dark 2026 resolves its parent rules, JSONC comments and TypeScript scopes',()=>{
  const theme=codeTheme('Dark 2026');
  assert.equal(theme.variables['--code'],'#121314');
  for (const ext of ['json','jsonc']) {
    const json=tokens(theme,ext,'{ "fieldPath": "date", "rank": 12, // ID 123\n/* sample\n 42 */ }');
    assert.equal(json.get('"fieldPath"'),'color:#7EE787');
    assert.equal(json.get('"date"'),'color:#A5D6FF');
    assert.equal(json.get('12'),'color:#B5CEA8');
    assert.equal(json.get('// ID 123'),'color:#8B949E');
    assert.equal(json.get(' 42 */'),'color:#8B949E');
  }
  const ts=tokens(theme,'ts','const greet = (name: string) => "Hello"+name; // 123');
  assert.equal(ts.get('const'),'color:#FF7B72');
  assert.equal(ts.get('greet'),'color:#D2A8FF');
  assert.equal(ts.get('string'),'color:#4EC9B0');
  assert.equal(ts.get('name'),'color:#C9D1D9');
});

test('all bundled themes work offline across source modes and keep literal text',()=>{
  const languages=['typescript','tsx','jsx','javascript','json','jsonc','markdown','css','htm','python','sh','sql','rs','go','yaml'];
  assert.equal(themeNames.length,10);
  for (const name of themeNames) {
    const theme=codeTheme(name);
    for (const lang of languages) {
      const text='hello("😀") # 42';
      let result='';
      theme.tokenizer(lang)(text,null,(a,b,style)=>{
        result+=text.slice(a,b);
        assert.match(style,/^color:#[0-9A-F]{6}/i);
      });
      assert.equal(result,text);
    }
    assert.equal(theme.tokenizer('constructor'),null);
  }
  assert.equal(codeTheme('unknown'),null);
});
