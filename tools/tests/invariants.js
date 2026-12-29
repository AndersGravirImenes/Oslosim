// Fast static invariants check for Oslo Simulator and .agents/ customizations.
// Run: node tools/tests/invariants.js   (Node 22+, no packages)
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const bad=[],notes=[];
const fail=(area,msg)=>bad.push(`${area}: ${msg}`);
const exists=rel=>fs.existsSync(path.join(ROOT,rel));
const read=rel=>fs.readFileSync(path.join(ROOT,rel),'utf8');

// Strip // and /* */ comments while keeping string and template literals intact.
function stripComments(src){
  let out='',i=0,n=src.length,q='';
  while(i<n){
    const c=src[i],d=src[i+1];
    if(q){
      out+=c;
      if(c==='\\'&&i+1<n){out+=d;i+=2;continue}
      if(c===q)q='';
      i++;continue;
    }
    if(c==='/'&&d==='/'){i+=2;while(i<n&&src[i]!=='\n')i++;continue}
    if(c==='/'&&d==='*'){i+=2;while(i<n&&!(src[i]==='*'&&src[i+1]==='/'))i++;i+=2;continue}
    if(c==='\''||c==='"'||c==='`')q=c;
    out+=c;i++;
  }
  return out;
}

function parseFrontmatter(text){
  const m=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if(!m)return null;
  const fm={};
  const lines=m[1].split(/\r?\n/);
  let key=null,folded=false;
  for(const raw of lines){
    if(!raw.trim()||raw.trim().startsWith('#'))continue;
    const item=/^\s+-\s*(.*)$/.exec(raw);
    if(item&&key&&!folded){
      if(!Array.isArray(fm[key]))fm[key]=[];
      fm[key].push(item[1].trim().replace(/^["']|["']$/g,''));
      continue;
    }
    if(folded&&key&&/^\s+/.test(raw)){
      fm[key]=(fm[key]?fm[key]+' ':'')+raw.trim();
      continue;
    }
    const kv=/^([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
    if(!kv)continue;
    key=kv[1];folded=false;
    const v=kv[2].trim();
    if(v==='>-'||v==='>'||v==='|'){fm[key]='';folded=true;continue}
    if(v===''){fm[key]='';continue}
    if(v.startsWith('[')&&v.endsWith(']')){
      fm[key]=v.slice(1,-1).split(',').map(s=>s.trim().replace(/^["']|["']$/g,'')).filter(Boolean);
      continue;
    }
    fm[key]=v.replace(/^["']|["']$/g,'');
  }
  return fm;
}

// 1. index.html credit line and script load order
if(!exists('index.html')){
  fail('index.html','missing file');
}else{
  const html=read('index.html');
  const cm=/<div[^>]*id=["']credit["'][^>]*>([\s\S]*?)<\/div>/i.exec(html);
  if(!cm)fail('index.html','missing #credit element');
  else{
    if(!/OpenStreetMap/i.test(cm[1]))fail('index.html','#credit must mention OpenStreetMap');
    if(!/Kartverket/i.test(cm[1]))fail('index.html','#credit must mention Kartverket');
  }
  const scripts=[...html.matchAll(/<script\s+src="([^"]+\.js)"\s*><\/script>/g)].map(m=>m[1]);
  if(!scripts.length)fail('index.html','no <script src="..."> tags found');
  for(const s of scripts){
    if(!exists(s))fail('index.html',`missing script file: ${s}`);
  }
  const pos=new Map(scripts.map((s,i)=>[s,i]));
  const before=(a,b)=>{
    if(!pos.has(a))return fail('load-order',`missing ${a} in index.html`);
    if(!pos.has(b))return fail('load-order',`missing ${b} in index.html`);
    if(pos.get(a)>=pos.get(b))fail('load-order',`${a} must load before ${b}`);
  };
  for(const s of['suncalc.js','flatqueue.js'])before(s,'common.js');
  for(const s of['gfx.js','sim.js','transit.js'])before('common.js',s);
  for(const s of['skiordie.js','bislett.js','skate.js','calgames.js','cannon.js','paperboy.js','ullevaal.js','osloarcade.js','northug.js','tycoon.js','simtower.js','simcity.js','kollenhopp.js','coaster.js','hospital.js','harbor.js','transport.js','manager.js','festival.js','nordmarka.js','biathlon.js'])before('retro.js',s);
  for(const s of['online.js','house.js'])before(s,'build.js');
  for(const s of['build.js','photo.js','race.js'])before('rules.js',s);
  before('race.js','main.js');
  before('main.js','lang.js');
  before('lang.js','app.js');
  notes.push(`${scripts.length} scripts`);
}

// 2. worker bundle files
const workerFiles=['common.js','earcut.js','extra.js','portals.js','worker.js'];
for(const f of workerFiles)if(!exists(f))fail('worker-bundle',`missing ${f}`);

// 3. transit.js determinism
if(!exists('transit.js'))fail('transit.js','missing file');
else{
  const code=stripComments(read('transit.js'));
  if(/\bMath\.random\s*\(/.test(code))fail('transit.js','Math.random() is forbidden (timetable must follow clock alone)');
  if(/\bDate\.now\s*\(/.test(code))fail('transit.js','Date.now() is forbidden (no local time in transit.js)');
  if(/\bnew\s+Date\b/.test(code))fail('transit.js','new Date is forbidden (no local time in transit.js)');
}

// 4. renderer purity (gfx.js, worker.js)
for(const f of['gfx.js','worker.js']){
  if(!exists(f)){fail(f,'missing file');continue}
  const code=stripComments(read(f));
  if(/\bfetch\s*\(/.test(code))fail(f,'fetch() is forbidden in renderer/worker code');
}

// 5. JSON syntax checks (all non-tile data/*.json + fronts.json + hooks.json)
const dataDir=path.join(ROOT,'data');
const jsonFiles=(fs.existsSync(dataDir)?fs.readdirSync(dataDir).filter(f=>f.endsWith('.json')&&!/^b\d+_\d+\.json$/.test(f)).sort().map(f=>'data/'+f):[]);
jsonFiles.push('tools/city/fronts.json');
if(exists('.agents/hooks.json'))jsonFiles.push('.agents/hooks.json');
for(const f of jsonFiles){
  if(!exists(f)){fail('json',`missing ${f}`);continue}
  try{JSON.parse(read(f))}catch(e){fail('json',`${f}: ${e.message}`)}
}
notes.push(`${jsonFiles.length} json`);

// 5b. Norwegian (nb) parity check for index.html game buttons and category tabs
if(exists('index.html')&&exists('lang.js')){
  const vm=require('vm'),html=read('index.html');
  const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  const allow=new Set(['Slåball','100 m sprint','Paraglider']);
  const ctx={
    document:{getElementById:()=>null,documentElement:{},body:null},
    localStorage:{getItem:()=>'nb',setItem(){}},
    matchMedia:()=>({matches:false}),
    MutationObserver:class{observe(){}},
    addEventListener(){},dispatchEvent(){},Event:class{},self:null
  };
  ctx.self=ctx;
  try{
    vm.runInNewContext(read('lang.js'),ctx,{filename:'lang.js'});
    const tr=ctx.OSLO_LANG?.t;
    if(typeof tr!=='function')fail('i18n','lang.js did not expose OSLO_LANG.t');
    else{
      const strs=[];
      for(const m of html.matchAll(/<button\s+class="game"[^>]*><b>([^<]+)<\/b><span>([^<]+)<\/span><\/button>/g)){
        strs.push(decode(m[1]),decode(m[2]));
      }
      for(const m of html.matchAll(/<button[^>]*data-cat="[^"]+"[^>]*>([^<]+)<\/button>/g)){
        strs.push(decode(m[1]));
      }
      let checked=0;
      for(const s of new Set(strs)){
        checked++;
        if(!allow.has(s)&&tr(s)===s)fail('i18n',`missing nb translation for index.html string: "${s}"`);
      }
      notes.push(`${checked} nb strings`);
    }
  }catch(e){fail('i18n',`lang.js failed in vm: ${e.message}`)}
}

// 6. .agents/ customization validation (when present)
let ruleCount=0,skillCount=0,agentCount=0,hookCount=0;
if(exists('.agents')){
  const rulesDir=path.join(ROOT,'.agents/rules');
  if(fs.existsSync(rulesDir)){
    const validTriggers=new Set(['always_on','model_decision','glob','manual']);
    for(const f of fs.readdirSync(rulesDir).filter(x=>x.endsWith('.md')).sort()){
      ruleCount++;
      const fm=parseFrontmatter(fs.readFileSync(path.join(rulesDir,f),'utf8'));
      if(!fm){fail('agents/rules',`${f}: missing YAML frontmatter`);continue}
      if(!validTriggers.has(fm.trigger))fail('agents/rules',`${f}: invalid trigger "${fm.trigger||''}"`);
      if(fm.trigger==='glob'&&!(typeof fm.globs==='string'&&fm.globs.trim()))fail('agents/rules',`${f}: trigger: glob requires non-empty globs`);
    }
  }
  const skillsDir=path.join(ROOT,'.agents/skills');
  if(fs.existsSync(skillsDir)){
    for(const d of fs.readdirSync(skillsDir,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort()){
      skillCount++;
      const sf=path.join(skillsDir,d,'SKILL.md');
      if(!fs.existsSync(sf)){fail('agents/skills',`${d}: missing SKILL.md`);continue}
      const fm=parseFrontmatter(fs.readFileSync(sf,'utf8'));
      if(!fm){fail('agents/skills',`${d}/SKILL.md: missing YAML frontmatter`);continue}
      if(!fm.name)fail('agents/skills',`${d}/SKILL.md: missing name`);
      if(!fm.description)fail('agents/skills',`${d}/SKILL.md: missing description`);
    }
  }
  const agentsDir=path.join(ROOT,'.agents/agents');
  if(fs.existsSync(agentsDir)){
    const validModels=new Set(['inherit','flash','pro']);
    const badTools=new Set(['view_file','write_to_file','replace_file_content']);
    const knownTools=new Set(['read_file','edit_file','write_file','run_command','send_message']);
    for(const f of fs.readdirSync(agentsDir).filter(x=>x.endsWith('.md')).sort()){
      agentCount++;
      const fm=parseFrontmatter(fs.readFileSync(path.join(agentsDir,f),'utf8'));
      if(!fm){fail('agents/agents',`${f}: missing YAML frontmatter`);continue}
      if(!fm.name)fail('agents/agents',`${f}: missing name`);
      if(!fm.description)fail('agents/agents',`${f}: missing description`);
      if(!validModels.has(fm.model))fail('agents/agents',`${f}: invalid model "${fm.model||''}" (expected inherit|flash|pro)`);
      if(fm.tools!==undefined){
        const list=Array.isArray(fm.tools)?fm.tools:[String(fm.tools)].filter(Boolean);
        for(const t of list){
          if(badTools.has(t)||!knownTools.has(t))fail('agents/agents',`${f}: invalid or unsupported tool name "${t}"`);
        }
      }
    }
  }
  const hooksFile=path.join(ROOT,'.agents/hooks.json');
  if(fs.existsSync(hooksFile)){
    let cfg=null;
    try{cfg=JSON.parse(fs.readFileSync(hooksFile,'utf8'))}catch(e){}
    if(cfg&&(typeof cfg!=='object'||Array.isArray(cfg)))fail('agents/hooks','hooks.json must be a JSON object');
    else if(cfg){
      const checkHandler=h=>{
        if(!h||typeof h.command!=='string')return fail('agents/hooks','handler missing command string');
        hookCount++;
        for(const m of h.command.matchAll(/\.\/hooks\/[\w./-]+/g)){
          const target=path.join(ROOT,'.agents',m[0].slice(2));
          if(!fs.existsSync(target))fail('agents/hooks',`missing hook script: ${m[0]}`);
        }
      };
      for(const[name,spec]of Object.entries(cfg)){
        if(!spec||typeof spec!=='object')continue;
        for(const ev of['PreToolUse','PostToolUse']){
          for(const grp of spec[ev]||[])for(const h of grp.hooks||[])checkHandler(h);
        }
        for(const ev of['SessionStart','PreInvocation','PostInvocation','Stop']){
          for(const h of spec[ev]||[])checkHandler(h);
        }
        if(spec.enabled===false)notes.push(`hook ${name} disabled`);
      }
    }
  }
  notes.push(`.agents: ${ruleCount} rules, ${skillCount} skills, ${agentCount} agents, ${hookCount} hook handlers`);
}

// 7. GitHub Pages staging hygiene in .github/workflows/check.yml
if(exists('.github/workflows/check.yml')){
  const wf=read('.github/workflows/check.yml');
  const pub=/^\s{2}publish:([\s\S]*)$/m.exec(wf);
  if(pub){
    const body=pub[1];
    if(/upload-pages-artifact[\s\S]*?path:\s*\./.test(body))fail('pages','publish job must not upload path: . directly');
    if(!/upload-pages-artifact[\s\S]*?path:\s*_site\b/.test(body))fail('pages','publish job must upload path: _site');
    const stage=/cp\s+-a\s+([^\n]+)\s+_site\//.exec(body);
    if(!stage)fail('pages','publish job missing cp -a ... _site/ staging command');
    else{
      const tokens=new Set(stage[1].trim().split(/\s+/));
      for(const req of['*.js','index.html','privacy.html','delete.html','manifest.webmanifest','THIRD_PARTY.md','thumb.jpg','.nojekyll','files.txt','data','fonts','icons','kollen']){
        if(!tokens.has(req))fail('pages',`publish staging missing required entry: ${req}`);
      }
      notes.push('pages staging ok');
    }
  }
}

// 8. tools/city portability and generator exec() string-slice anchors
function stripHashComments(src,isSh){
  let out='',i=0,n=src.length,q='';
  while(i<n){
    const c=src[i];
    if(q){
      out+=c;
      if(c==='\\'&&i+1<n){out+=src[i+1];i+=2;continue}
      if(src.startsWith(q,i)){out+=q.slice(1);i+=q.length;q='';continue}
      i++;continue;
    }
    if(c==='#'&&(!isSh||i===0||/\s/.test(src[i-1]))){while(i<n&&src[i]!=='\n')i++;continue}
    if(!isSh&&(c==='\''||c==='"')&&src[i+1]===c&&src[i+2]===c){q=c+c+c;out+=q;i+=3;continue}
    if(c==='\''||c==='"'){q=c;out+=c;i++;continue}
    out+=c;i++;
  }
  return out;
}
function walkFiles(dir,exts,out=[]){
  if(!fs.existsSync(dir))return out;
  for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,ent.name);
    if(ent.isDirectory()){if(ent.name!=='__pycache__')walkFiles(full,exts,out)}
    else if(exts.has(path.extname(ent.name)))out.push(full);
  }
  return out;
}
const cityFiles=walkFiles(path.join(ROOT,'tools/city'),new Set(['.py','.js','.sh'])).sort();
const badPath=/\/(?:home|Users|mnt|var|opt)\/|['"]\/tmp\/|\.\.\/site3?\b/;
for(const full of cityFiles){
  const rel=path.relative(ROOT,full).replaceAll('\\','/'),ext=path.extname(full),raw=fs.readFileSync(full,'utf8');
  const code=ext==='.js'?stripComments(raw):stripHashComments(raw,ext==='.sh');
  const check=rel==='tools/city/pack3.py'?code.replace(`.replace("D='../site/data'",`,''):code;
  const m=badPath.exec(check);
  if(m)fail('city-portability',`${rel}: hardcoded path "${m[0]}"`);
}
const anchors=[
  ['tools/extract/pack.py',["D='../site/data'","STY=lambda o:o['s']"]],
  ['tools/extract/rd.py',["X0,Y0,NX","names=[''];"]],
  ['tools/extract/ex1.py',["LB="]],
  ['tools/extract/pt2.py',["def assemble","kidx="]],
  ['tools/city/shops.py',["FOOD="]],
  ['tools/city/unigen.py',["random.seed(7)"]],
  ['tools/city/ntgen.py',["MU=21.6"]],
  ['tools/city/stgen.py',["from stground import OUT,INN,zroad,zup,f as interp","S_,E_,W_="]],
  ['tools/city/dkgen.py',["from base import ground,X0,Y0","# ---- everything together"]]
];
let anchorCount=0;
for(const[rel,subs]of anchors){
  if(!exists(rel)){fail('city-anchors',`missing ${rel}`);continue}
  const raw=read(rel);
  for(const sub of subs){
    anchorCount++;
    if(!raw.includes(sub))fail('city-anchors',`${rel}: missing anchor ${JSON.stringify(sub)}`);
  }
}
notes.push(`${cityFiles.length} city scripts, ${anchorCount} anchors`);

if(bad.length){
  for(const line of bad)console.error('FAILED',line);
  process.exit(1);
}
console.log(`ok: invariants passed (${notes.join(', ')})`);
