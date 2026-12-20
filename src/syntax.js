// Apply VS Code's TextMate colours to the existing CodeMirror editor and Markdown examples. GPT-6.3 Astra.
import {Annotation} from '@codemirror/state';
import {Registry, EncodedTokenMetadata as token, FontStyle} from '@shikijs/vscode-textmate';
import {createJavaScriptRegexEngine} from '@shikijs/engine-javascript';
import {Decoration, ViewPlugin} from '@codemirror/view';
import {HighlightStyle, syntaxHighlighting} from '@codemirror/language';
import jsonc from '@shikijs/langs/jsonc';
import typescript from '@shikijs/langs/typescript';
import tsx from '@shikijs/langs/tsx';
import jsx from '@shikijs/langs/jsx';
import javascript from '@shikijs/langs/javascript';
import markdown from '@shikijs/langs/markdown';
import html from '@shikijs/langs/html';
import css from '@shikijs/langs/css';
import yaml from '@shikijs/langs/yaml';
import python from '@shikijs/langs/python';
import shell from '@shikijs/langs/shellscript';
import sql from '@shikijs/langs/sql';
import go from '@shikijs/langs/go';
import rust from '@shikijs/langs/rust';
import catalog from './vscode-themes.json' with {type:'json'};

export const themeNames = Object.keys(catalog.themes);
const languages = new Map();
const grammars = new Map();
for (const [aliases, definitions] of [
  ['json jsonc',jsonc], ['ts typescript mts cts',typescript], ['tsx',tsx], ['jsx',jsx],
  ['js mjs cjs javascript',javascript], ['md markdown',markdown], ['html htm',html],
  ['css',css], ['yaml yml',yaml], ['py python',python], ['sh bash shell zsh',shell],
  ['sql',sql], ['go',go], ['rust rs',rust]
]) {
  for (const grammar of definitions) grammars.set(grammar.scopeName,grammar);
  for (const name of aliases.split(' ')) languages.set(name,definitions.at(-1).scopeName);
}
// Markdown's JSON fences refer to source.json. Files named *.json can contain comments, too.
// Use the JSONC grammar in both places so numbers inside comments stay comments. GPT-6.3 Astra.
grammars.set('source.json',{...jsonc[0],scopeName:'source.json'});

export function supportsSyntax(extension) {
  return languages.has(extension.toLowerCase());
}

function resolveTheme(name) {
  const {parent,light,colors,tokenColors} = catalog.themes[name];
  const inherited = parent ? resolveTheme(parent) : {colors:{},tokenColors:[]};
  return {light,colors:{...inherited.colors,...colors},tokenColors:[...inherited.tokenColors,...tokenColors]};
}

const engine = createJavaScriptRegexEngine({forgiving:true});
export function codeTheme(name) {
  if (!themeNames.includes(name)) return null;
  const {light,colors,tokenColors} = resolveTheme(name);
  const foreground = colors['editor.foreground'] || (light ? '#000000' : '#FFFFFF');
  const background = colors['editor.background'] || (light ? '#FFFFFF' : '#000000');
  const registry = new Registry({
    onigLib:{createOnigScanner:engine.createScanner,createOnigString:engine.createString},
    loadGrammar:scope=>grammars.get(scope),
    theme:{name,settings:[{settings:{foreground,background}},...tokenColors]}
  });
  const palette = registry.getColorMap();
  const styles = new Map();
  const scanners = new Map();
  function style(bits) {
    if (!styles.has(bits)) {
      const flags = token.getFontStyle(bits);
      const lines = [flags & FontStyle.Underline && 'underline',flags & FontStyle.Strikethrough && 'line-through'].filter(Boolean);
      let css = 'color:'+palette[token.getForeground(bits)];
      if (flags & FontStyle.Italic) css += ';font-style:italic';
      if (flags & FontStyle.Bold) css += ';font-weight:bold';
      if (lines.length) css += ';text-decoration:'+lines.join(' ');
      styles.set(bits,css);
    }
    return styles.get(bits);
  }
  function tokenizer(extension) {
    const scope = languages.get(extension.toLowerCase());
    if (!scope) return null;
    if (scanners.has(scope)) return scanners.get(scope);
    const grammar = registry.loadGrammar(scope);
    const scan = (text,stack,paint) => {
      // Like VS Code, skip extremely long lines rather than running regexes over minified files.
      if (text.length > 20000) return stack;
      // Do not time out ordinary lines while the grammar compiles on first use.
      // Keep a work limit for unusually long inputs. Found and fixed by GPT-6.3 Astra.
      const {tokens,ruleStack,stoppedEarly} = grammar.tokenizeLine2(text,stack,text.length>1024 ? 50 : 0);
      if (stoppedEarly) return stack;
      if (paint) for (let i=0; i<tokens.length; i+=2) {
        const from=tokens[i], to=tokens[i+2] ?? text.length;
        if (from < to) paint(from,to,style(tokens[i+1]));
      }
      return ruleStack;
    };
    scanners.set(scope,scan);
    return scan;
  }
  return {name,tokenizer,variables:{
    '--code':background,'--code-text':foreground,
    '--code-gutter':colors['editorLineNumber.foreground'] || (light?'#616161':'#858585'),
    '--code-current':colors['editorLineNumber.activeForeground'] || foreground,
    '--code-cursor':colors['editorCursor.foreground'] || foreground,
    '--code-selection':colors['editor.selectionBackground'] || (light?'#ADD6FF':'#264F78'),
    '--code-active':colors['editor.lineHighlightBackground'] || (light?'#00000009':'#ffffff09'),
    '--code-target':light?'#d6972026':'#e9b75421','--code-rail':light?'#b8860b':'#e9b754'
  }};
}

// Remember the parser state at line boundaries, not copies of the text. Only paint visible lines.
// Long jumps scan earlier context in small batches so typing and scrolling still work. GPT-6.3 Astra.
export function syntaxExtension(scan) {
  const more = Annotation.define();
  const plugin = ViewPlugin.fromClass(class {
    states = [null];
    decorations = Decoration.none;
    frame = 0;
    constructor(view) { this.paint(view); }
    update(update) {
      if (update.docChanged) {
        update.changes.iterChangedRanges(from=>{
          this.states.length = Math.min(this.states.length,update.startState.doc.lineAt(from).number);
        });
      }
      if (update.docChanged || update.viewportChanged || update.transactions.some(t=>t.annotation(more))) this.paint(update.view);
    }
    paint(view) {
      const {doc} = view.state;
      const end = performance.now()+8;
      const marks = [];
      let last=0;
      // A folded section may span thousands of lines inside one viewport. Reuse the
      // cached state across that gap without creating decorations for the hidden text.
      ranges: for (const range of view.visibleRanges) {
        const first=Math.max(last+1,doc.lineAt(range.from).number);
        last=doc.lineAt(range.to).number;
        for (let n=Math.min(first,this.states.length); n<=last; n++) {
          if (n<first && n%32===0 && performance.now()>end) {
            if (!this.frame) this.frame=requestAnimationFrame(()=>{
              this.frame=0;
              view.dispatch({annotations:more.of(true)});
            });
            break ranges;
          }
          const line=doc.line(n);
          this.states[n]=scan(line.text,this.states[n-1],n<first ? null : (a,b,style)=>{
            marks.push(Decoration.mark({attributes:{style}}).range(line.from+a,line.from+b));
          });
        }
      }
      this.decorations=Decoration.set(marks);
    }
    destroy() { cancelAnimationFrame(this.frame); }
  },{decorations:value=>value.decorations});
  // Suppress basicSetup's fallback highlighter without replacing the parser, search or history.
  return [syntaxHighlighting(HighlightStyle.define([])),plugin];
}
