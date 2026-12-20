// Refresh the offline colour themes from a pinned VS Code release. Run only when upgrading VS Code. GPT-6.3 Astra.
import {parse} from 'jsonc-parser';
import {writeFile} from 'node:fs/promises';

const revision = 'c1c08d4bc39acf595a956a93846b9cd257d466af'; // VS Code 1.150.0
const root = 'https://raw.githubusercontent.com/microsoft/vscode/' + revision + '/extensions/theme-defaults/';
async function read(path) {
  const response = await fetch(new URL(path, root));
  if (!response.ok) throw Error(path + ': ' + response.status);
  const errors = [];
  const json = parse(await response.text(), errors, {allowTrailingComma:true});
  if (errors.length) throw Error('Invalid theme file ' + path);
  return json;
}

const {contributes} = await read('package.json');
const byPath = new Map(contributes.themes.map(({id,path}) => [new URL(path,root).href,id]));
const keys = ['editor.background','editor.foreground','editor.selectionBackground','editorCursor.foreground',
  'editor.lineHighlightBackground','editorLineNumber.foreground','editorLineNumber.activeForeground'];
const themes = await Promise.all(contributes.themes.map(async ({id,path,uiTheme}) => {
  const {include,colors = {},tokenColors = []} = await read(path);
  const parent = include && byPath.get(new URL(include,new URL(path,root)).href);
  if (include && !parent) throw Error('Missing parent of ' + id);
  // Omit workbench chrome. Keep the original ordered scope rules and resolve inheritance just once at run time.
  return [id,{parent,light:uiTheme==='vs'||uiTheme==='hc-light',
    colors:Object.fromEntries(keys.filter(key=>colors[key]).map(key=>[key,colors[key]])),tokenColors}];
}));
await writeFile(new URL('../src/vscode-themes.json',import.meta.url),
  JSON.stringify({revision,themes:Object.fromEntries(themes)},null,2)+'\n');
