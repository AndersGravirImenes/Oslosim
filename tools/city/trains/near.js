const fs=require('fs'),vm=require('vm'),D='/home/claude/site3/';const c={atob,Math,console};vm.createContext(c);vm.runInContext(fs.readFileSync(D+'common.js','utf8')+';this.parseRoads=parseRoads',c);
const R=c.parseRoads(fs.readFileSync(D+'data/roads.json','utf8'),JSON.parse(fs.readFileSync(D+'data/cycle.json')));
const o=[];let L=0,T=0;for(const e of R.E)if(e.k===12){o.push([e.f,e.w,Array.from(e.p).map(v=>Math.round(v*100)/100)]);L+=e.L;if(e.f&4)T+=e.L}fs.writeFileSync('rail.json',JSON.stringify(o));console.log(o.length,'rail edges km',L/1000,'tunnel',T/1000)
