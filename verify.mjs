import {move,install,remove,initial,manufacture,simulate,flux,slots,box} from './model.mjs'
function check(a,m) {if(!a) throw Error(m)}
let a=initial(),b=install(a,'S1',manufacture('mini'));check(!a.S1 && b.S1.id==='mini','add');
let c=move(b,'S1','S3');check(!c.S1 && c.S3.id==='mini','move');
check(!remove(c,'S3').S3,'remove');
for(let f of [()=>move(b,'S1','E2'),()=>move(b,'C','S2'),()=>install(a,'S1',{...manufacture('mini'),d:81}),()=>install(a,'C',manufacture('nas')),()=>install(a,'S3',{...manufacture('mini'),w:NaN})]) {let failed=false;try{f()}catch{failed=true}check(failed,'invalid accepted')}
const empty=simulate({}),base=simulate(a), more=simulate(b), noCore=simulate(remove(a,'C'));
console.log('Scores', [empty,base,more,noCore].map(x=>x.q));
check(empty.q>noCore.q && noCore.q>base.q && base.q>more.q,'obstacles');check(flux(base,0,empty)===0 && flux(base,40,empty)*2===flux(base,80,empty),'fan');
check(base.paths.length>6,'paths');
for (let p of base.paths) for(let pt of p) for(let [k,e] of Object.entries(a)) {let bx=box(k,e);check(!pt.every((v,i)=>Math.abs(v-bx.c[i])<bx.s[i]/2),'path crosses '+k)}
console.log('OK',base.paths.length,'paths',slots.length,'slots');
import {serialize,deserialize} from './model.mjs';
for(let p of [0,25,78,100])check(serialize(deserialize(serialize(a,p)).a,p)===serialize(a,p),'scenario roundtrip')
import {readFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
for(let id of ['w','h','d','watts'])check(!html.includes('id="'+id+'"'),'duplicate id '+id);
console.log('Éxito: enlace y campos');
