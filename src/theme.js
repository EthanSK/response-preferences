// Keep code theme choices local to this browser, separate from the file and Codex's UI. GPT-6.3 Astra.
import {codeTheme,themeNames} from './syntax.js';
import {paintCode} from './markdown.js';

// Generated documents carry only whitelisted appearance values, never the config itself.
const hex = /^#[0-9a-f]{6}$/i;
const fonts = /^[\w ,"'.-]{1,200}$/u;
function mix(a, b, amount) {
  const rgb = value => [1,3,5].map(i => parseInt(value.slice(i,i+2),16));
  return '#' + rgb(a).map((v,i) => Math.round(v+(rgb(b)[i]-v)*amount).toString(16).padStart(2,'0')).join('');
}
function alpha(color, opacity) {
  return `rgba(${[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).join(',')},${opacity})`;
}
export function installAppearance(root, appearance = {}, onTheme) {
  const byId = id=>document.getElementById(id);
  const button=byId('settings'), panel=byId('preferences');
  const modeSelect=byId('appearance'), codeSelect=byId('code-theme');
  const sample=byId('theme-sample'), note=byId('preference-note');
  const storageKey='response-preferences.viewer.theme.v1';
  const group=codeSelect.querySelector('optgroup');
  for (const name of themeNames) group.append(new Option(name,name));
  let current;
  function fit() {
    if (!panel.hidden) panel.style.maxHeight=Math.max(0,innerHeight-panel.getBoundingClientRect().top-8)+'px';
  }
  addEventListener('resize',fit);
  function show(open) {
    panel.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    if (open) {
      fit();
      modeSelect.focus({preventScroll:true});
    }
  }
  button.onclick=()=>show(panel.hidden);
  const dismiss=event=>{
    if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) show(false);
  };
  document.addEventListener('pointerdown',dismiss);
  document.addEventListener('focusin',dismiss);
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !panel.hidden) {show(false);button.focus();}
  });
  function read() {
    let saved;
    try { saved=JSON.parse(localStorage.getItem(storageKey)); } catch { /* Storage is optional for local exports. */ }
    modeSelect.value=['light','dark'].includes(saved?.appearance) ? saved.appearance : 'auto';
    codeSelect.value=themeNames.includes(saved?.code) || saved?.code==='original' ? saved.code : 'auto';
  }
  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;

  function apply(mode) {
    root.dataset.theme = mode;
    // Clear the previous palette so the light/dark defaults can take over.
    for (const name of ['bg','chrome','panel','panel-strong','line','line-strong','text','muted','accent','link','accent-soft','accent-strong','selection','ui','mono','code','code-text']) root.style.removeProperty('--'+name);
    const theme = appearance[mode];
    if (theme && ['surface','ink','accent'].every(k=>hex.test(theme[k]))) {
      const {surface,ink,accent} = theme;
      const strength = typeof theme.contrast==='number' ? Math.min(100,Math.max(0,theme.contrast))/50 : 1;
      const values = {
        bg:surface,text:ink,accent,link:mode==='dark'?mix(accent,ink,.4):accent,
        chrome:mix(surface,ink,.06*strength),panel:mix(surface,ink,.12*strength),
        'panel-strong':mix(surface,ink,.19*strength),line:mix(surface,ink,.13*strength),
        'line-strong':mix(surface,ink,.25*strength),muted:mix(surface,ink,.6),
        'accent-soft':alpha(accent,.18),'accent-strong':alpha(accent,.4),selection:alpha(accent,.28)
      };
      if (fonts.test(theme.ui || '')) values.ui=theme.ui+',Inter,-apple-system,BlinkMacSystemFont,sans-serif';
      if (fonts.test(theme.code || '')) values.mono=theme.code+',ui-monospace,Menlo,monospace';
      for (const [key,value] of Object.entries(values)) root.style.setProperty('--'+key,value);
      // Retain Linear's distinct code surface; other chrome seeds use a quiet inset.
      if (theme.codeThemeId !== 'linear') {
        root.style.setProperty('--code',mix(surface,ink,.035));
        root.style.setProperty('--code-text',ink);
      }
    }
  }
  function refresh() {
    const configured=['light','dark'].includes(appearance.mode) ? appearance.mode : media?.matches ? 'light' : 'dark';
    const mode=modeSelect.value==='auto' ? configured : modeSelect.value;
    apply(mode);
    const automatic=mode==='dark' ? 'Dark 2026' : 'Light 2026';
    codeSelect.options[0].textContent='Auto · '+automatic;
    const name=codeSelect.value==='auto' ? automatic : codeSelect.value;
    if (current?.name===name || (name==='original' && current===null)) return;
    current=codeTheme(name);
    sample.textContent='// '+(current?.name || 'Original viewer colours')+'\n{ "items": 12, "type": "code" }';
    paintCode(sample,'json',current);
    onTheme(current);
  }
  function save() {
    try {
      localStorage.setItem(storageKey,JSON.stringify({appearance:modeSelect.value,code:codeSelect.value}));
      note.textContent='';
    } catch { note.textContent='Could not save settings in this browser. Changes only apply to this tab.'; }
    refresh();
  }
  read();
  refresh();
  media?.addEventListener?.('change',refresh);
  addEventListener('storage',event=>{
    if (event.key===storageKey || event.key===null) {read();refresh();}
  });
  modeSelect.onchange=codeSelect.onchange=save;
  byId('theme').onclick=()=>{modeSelect.value=root.dataset.theme==='light'?'dark':'light';save();};
  return next=>{appearance=next;refresh();};
}
