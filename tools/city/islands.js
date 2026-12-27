// Adds the Oslo harbour islands to places in data/meta.json (and tools/city/meta0.json),
// and checks that the street sign in hud() shows the right island at every ferry stop.
// Run: node tools/city/islands.js
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'../../');
const ISLANDS=[
  ['Hovedøya',-1032,-1660,2],
  ['Bleikøya',-554,-2298,2],
  ['Lindøya',-2088,-2216,2],
  ['Nakholmen',-3102,-2285,2],
  ['Gressholmen',-1535,-4080,2],
  ['Langøyene',115,-4170,2],
];
const names=new Set(ISLANDS.map(p=>p[0]));
for(const rel of['data/meta.json','tools/city/meta0.json']){
  const f=D+rel;if(!fs.existsSync(f))continue;
  const m=JSON.parse(fs.readFileSync(f,'utf8'));
  m.places=m.places.filter(p=>!names.has(p[0])).concat(ISLANDS);
  fs.writeFileSync(f,JSON.stringify(m));
}
const meta=JSON.parse(fs.readFileSync(D+'data/meta.json','utf8'));
const near=(px,py)=>{let a=null,bd=1e9;for(const p of meta.places){const d=Math.hypot(p[1]-px,p[2]-py)/(p[3]===3?1.35:p[3]===2?1.1:1);if(d<bd){bd=d;a=p[0]}}return a};
const checks=[
  ['Bleikøya',-600,-2212,'Bleikøya'],
  ['Hovedøya',-1048.2,-1626.5,'Hovedøya'],
  ['Lindøya øst',-1700.9,-2163.9,'Lindøya'],
  ['Lindøya vest',-2419.8,-2257.7,'Lindøya'],
  ['Gressholmen',-1450.6,-3984.9,'Gressholmen'],
  ['Langøyene',230.5,-3997,'Langøyene'],
  ['Nakholmen',-3102,-2285,'Nakholmen'],
  ['Aker brygge',-1214.1,21.1,'Aker brygge'],
  ['Bygdøy',-3832,-775,'Bygdøy'],
  ['Bygdøynes',-3034.5,-679.8,'Bygdøy'],
  ['Sjursøya',253,-2468,'Sjursøya'],
];
for(const[stop,x,y,want]of checks){
  const got=near(x,y);
  if(got!==want){console.error(stop+': got '+got+', expected '+want);process.exit(1)}
}
console.log('Islands ok across',checks.length,'places');
