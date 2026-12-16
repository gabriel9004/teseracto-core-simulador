export const faces={C:'Núcleo',S:'Sur',E:'Este',N:'Norte',W:'Oeste'};
export const slots=['C',...['S','E','N','W'].flatMap(a=>[a+'1',a+'2',a+'3'])];
export const heights=['','alto','medio','bajo'];
export const label=k=>k==='C'?faces.C:faces[k[0]]+' · '+heights[k[1]];
export const idx=k=>({C:0,S:0,E:1,N:2,W:3})[k[0]];
export const bounds=k=>k==='C'?[240,200,240]:[260,60,80];
export const catalog={
 nas:['NAS · 4 bahías',198,160,230,42],
 switch:['Switch · 8 puertos',254,36,70,12],
 patch:['Panel de parcheo',254,45,55,0],
 pack:['3 × Mini-PC',249,45,80,75],
 mini:['Mini-PC',110,40,80,25],
 custom:['Personalizado',160,45,75,20]
};
export function manufacture(id) {const [,w,h,d,watts]=catalog[id]; return {id,w,h,d,watts}}
export const initial=()=>({C:manufacture('nas'),E2:manufacture('pack'),N1:manufacture('patch'),W2:manufacture('switch')});
export function box(k,e){
 const v=idx(k), t=235-e.d/2, y=(2-Number(k[1]))*78;
 return {c:k==='C'?[0,-10,0]:[[0,y,t],[t,y,0],[0,y,-t],[-t,y,0]][v],s:v%2?[e.d,e.h,e.w]:[e.w,e.h,e.d]}
}
export function install(a,k,e){
 if(!slots.includes(k)||!Object.hasOwn(catalog,e.id)) throw Error('Posición o equipo no válido.');
 if(a[k]) throw Error('Posición ocupada. Selecciona una libre.');
 if(e.id==='nas'&&k!=='C') throw Error('El NAS requiere el núcleo.');
 const dims=[e.w,e.h,e.d], limits=bounds(k);
 if(dims.some((n,i)=>!Number.isInteger(n)||n<10||n>limits[i])) throw Error('No cabe. Espacio: '+limits.join(' × ')+' mm.');
 if(!Number.isInteger(e.watts)||e.watts<0||e.watts>5000) throw Error('Indica de 0 a 5000 W.');
 const b=box(k,e);
 for(let [l,item] of Object.entries(a)){
  const o=box(l,item);
  if(b.c.every((n,i)=>Math.abs(n-o.c[i])*2<b.s[i]+o.s[i])) throw Error('Choca con '+label(l)+'.');
 }
 return {...a,[k]:e}
}
export const remove=(a,k)=>{const b={...a};delete b[k];return b};
export const move=(a,from,to)=>install(remove(a,from),to,a[from]);
export const flux=(sim,pct,empty)=>sim.q/empty.q*pct;
export const watts=a=>Object.values(a).reduce((s,e)=>s+e.watts,0);
export function serialize(a,pct) {
 return [pct,...Object.entries(a).map(([k,e])=>[k,e.id,e.w,e.h,e.d,e.watts].join('.'))].join('~')
}
export function deserialize(str){
 const [p,...rest]=str.split('~');let a={};
 if(!/^\d{1,3}$/.test(p)||+p>100||rest.length>slots.length) throw Error('Escenario no válido.');
 for(let row of rest){
  const [k,id,w,h,d,watts]=row.split('.');
  a=install(a,k,{id,w:+w,h:+h,d:+d,watts:+watts})
 }
 return {a,pct:+p}
}
// Relative conductance model, NOT a thermal, pressure, or CFD calculation.
// Cubic grid, 20 mm. x,z: -230..230; y: -230..110. Null-normal flux on
// obstructions. 1.0 = extractor annulus; 0 = intake at sides and bottom.
// Constant positive conductances. SOR estimates the harmonic potential.
export function simulate(a) {
 const N=24,H=18,L=N*N,M=L*H,B=Object.entries(a).map(([k,e])=>box(k,e));
 const f=new Float64Array(M),state=new Int8Array(M),neigh=new Int32Array(M*6),n=new Uint8Array(M);
 const fans=[],free=[],coords=[];
 for(let i=0;i<M;i++){
  const x=(i%N)*20-230,y=Math.floor(i/L)*20-230,z=(Math.floor(i/N)%N)*20-230;
  coords.push([x,y,z]);const r=Math.hypot(x,z);
  const frame=[x,y,z].filter(v=>Math.abs(v)===130||Math.abs(v)===150).length>=2 && Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<=150;
  const obstruct=B.some(b=>Math.abs(x-b.c[0])<=b.s[0]/2+5 && Math.abs(y-b.c[1])<=b.s[1]/2+5 && Math.abs(z-b.c[2])<=b.s[2]/2+5);
  if(frame||obstruct){state[i]=-1;continue}
  if(y===110&&r>27&&r<96){state[i]=1;f[i]=1;fans.push(i)}
  else if((y===-230&&r>150)|| (y<=70 && (Math.abs(x)===230||Math.abs(z)===230))) state[i]=2;
  else {state[i]=3;free.push(i)}
 }
 for(let i=0;i<M;i++){
  if(state[i]===-1) continue;
  for(let j of [i-1,i+1,i-N,i+N,i-L,i+L]){
   if(j<0||j>=M||state[j]===-1||Math.abs(coords[i][0]-coords[j][0])>20||Math.abs(coords[i][2]-coords[j][2])>20)continue;
   neigh[i*6+n[i]++]=j
  }
 }
 for(let t=0;t<180;t++){
  let err=0;
  for(let i of free){
   if(!n[i])continue;
   let sum=0;
   for(let j=0;j<n[i];j++)sum+=f[neigh[i*6+j]];
   const d=1.71*(sum/n[i]-f[i]);f[i]+=d;
   err=Math.max(err,Math.abs(d))
  }
  if(err<1e-7)break
 }
 let q=0,paths=[],seed=703;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i of fans){
  let flow=0;
  for(let j=0;j<n[i];j++) flow+=1-f[neigh[i*6+j]];
  q+=flow;
  if(flow<1e-8)continue;
  let cur=i,chain=[coords[i]];
  for(let nn=0;nn<120&&state[cur]!==2;nn++){
   let out=0,best=-1;
   for(let j=0;j<n[cur];j++){
    const k=neigh[cur*6+j], drop=f[cur]-f[k];
    if(drop>1e-8){out+=drop;if(rand()*out<=drop)best=k}
   }
   if(best<0)break;
   cur=best; chain.push(coords[cur])
  }
  if(state[cur]!==2)continue;
  const [x,,z]=coords[i], [u,v,w]=coords[cur];
  const entry=[Math.abs(u)===230?Math.sign(u)*285:u,v===-230?-262:v,Math.abs(w)===230?Math.sign(w)*285:w];
  paths.push([entry,...chain.reverse(),[x,145,z],[x*1.12,218,z*1.12],[x*1.28,305,z*1.28]])
 }
 return {q,paths};
}
