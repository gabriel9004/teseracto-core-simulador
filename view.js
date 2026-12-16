import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {bounds,box,idx} from './model.mjs';
export async function build(pick){
 const $=id=>document.getElementById(id), canvas=$('view'),stage=$('stage');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.26;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,8,14000);
 const room=new RoomEnvironment(), pmrem=new T.PMREMGenerator(renderer);
 scene.environment=pmrem.fromScene(room,.03).texture;room.dispose();pmrem.dispose();
 scene.add(new T.HemisphereLight(0xd8fbff,0x537695,1.55));
 for(let [pos,c,intens] of [[[900,1500,600],0xfff4db,2.4],[[-1200,650,-400],0x9ed6ff,1.8]]){
  const l=new T.DirectionalLight(c,intens);l.position.set(...pos);scene.add(l)
 }
 const model=(await new GLTFLoader().loadAsync('./Teseracto-Core.glb')).scene;
 const blades=[], frameMats=new Set(), remove=[];
 model.traverse(m=>{
  if(!m.isMesh)return;
  if(/^Ventilador/.test(m.name)){
   if(m.name.includes('aspa'))blades.push(m)
  }else if(/^(T-0[1234]|Pivote|Base|Apoyo)/.test(m.name)){
   if(m.name.startsWith('T-04'))m.position.y=-.119;
   frameMats.add(m.material)
  }else remove.push(m)
 });
 if(blades.length!==7)throw Error('No se encontró el extractor');
 remove.forEach(m=>m.removeFromParent());
 model.scale.setScalar(1000);scene.add(model);
 const orbit=new OrbitControls(camera,canvas);orbit.enablePan=false;orbit.enableDamping=true;orbit.dampingFactor=.16;orbit.minDistance=470;orbit.maxDistance=4200;
 const axes={iso:[.78,.56,1],S:[0,.035,1],E:[1,.035,0],N:[0,.035,-1],W:[-1,.035,0],top:[0,1,.001]};
 const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
 let mode='iso',run=true,show=true,time=0,power=75,score=45,dirty=true;
 function redraw(){dirty=true}
 function look(k){
  $('camera').value=mode=k;
  const as=camera.aspect;
  const d=(k==='iso'?1480:1230)*Math.max(1,.9/as)*(stage.clientHeight<405?1.1:1);
  orbit.target.set(0,-18,0);camera.position.copy(orbit.target).add(new T.Vector3(...axes[k]).setLength(d));orbit.update();redraw()
 }
 const home=()=>look('iso');
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(w<1||h<1)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(mode!=='free')look(mode);redraw()
 }
 new ResizeObserver(resize).observe(stage);resize();
 orbit.addEventListener('change',redraw);orbit.addEventListener('start',()=>$('camera').value=mode='free');
 $('camera').onchange=ev=>look(ev.target.value);
 $('home').onclick=home;
 for(let [id,f] of [['plus',.83],['minus',1.2]])$(id).onclick=()=>{
  const v=camera.position.clone().sub(orbit.target);
  camera.position.copy(orbit.target).add(v.multiplyScalar(f));orbit.update();redraw()
 };
 $('shell').onclick=()=>{
  let x=$('shell').getAttribute('aria-pressed')!=='true';$('shell').setAttribute('aria-pressed',String(x));
  for(let m of frameMats){m.transparent=x;m.opacity=x?.16:1;m.depthWrite=!x;m.needsUpdate=true}
  redraw()
 };
 const matte=(color,metalness=.3)=>new T.MeshStandardMaterial({color,metalness,roughness:.45});
 const shell=matte(0x223844),inset=matte(0x0c141e),front=matte(0x405465),trim=matte(0x708491,.7),gold=matte(0xe19b51,.65);
 const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const led=basic(0x6affcb);
 const devices=new T.Group(),air=new T.Group();scene.add(devices,air);
 const cube=new T.BoxGeometry(1,1,1),wire=new T.EdgesGeometry(cube),accent=new T.LineBasicMaterial({color:0x74ffd0,toneMapped:false,transparent:true,opacity:.98});
 const mark=new T.LineSegments(wire,accent);scene.add(mark);
 const ghost=new T.Mesh(cube,new T.MeshBasicMaterial({color:0x64efc2,transparent:true,opacity:.07,depthWrite:false}));scene.add(ghost);
 let conf={};
 function select(k){
  const [w,h,d]=bounds(k),b=box(k,conf[k]||{w,h,d});
  mark.position.set(...b.c);mark.scale.set(...b.s.map(v=>v+3));ghost.position.copy(mark.position);ghost.scale.copy(mark.scale);ghost.visible=!conf[k];
  redraw()
 }
 function device(k,e){
  const group=new T.Group(),b=box(k,e);devices.add(group);
  group.position.set(...b.c);group.rotation.y=idx(k)*Math.PI/2;group.scale.set(e.w,e.h,e.d);
  function part(x,y,z,w,h,d,mat){
   let m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.slot=k;group.add(m);return m
  }
  const n=e.id==='pack'?3:1;
  for(let j=0;j<n;j++){
   const x=(j-(n-1)*.5)/n;
   part(x,0,-.02,.99/n,1,.96,shell);
   part(x,0,.47,.975/n,.94,.02,front);
   if(e.id==='nas'){
    for(let i=0;i<4;i++){
     const u=(i-1.5)*.229;
     part(u,0,.485,.21,.85,.01,inset);part(u,0,.492,.185,.81,.004,shell);
     part(u,-.28,.497,.125,.028,.005,trim);part(u,.3,.497,.054,.019,.005,led)
    }
    for(let i=0;i<8;i++)part(.30-i*.079,.501,-.18,.043,.002,.41,inset)
   }else if(e.id==='switch'||e.id==='patch'){
    const count=e.id==='patch'?12:8;
    for(let i=0;i<count;i++){
     const u=(i-(count-1)*.5)*.91/count;
     part(u,0,.487,.76/count,.39,.012,inset);part(u,-.105,.496,.49/count,.048,.005,gold);
     if(count===8)part(u,.32,.49,.025,.048,.016,led)
    }
   }else{
    part(x-.25/n,0,.49,.21/n,.055,.017,led);part(x+.26/n,0,.49,.1/n,.16,.016,inset);
    for(let i=0;i<6;i++)part(x+(.2-.08*i)/n,.501,-.07,.035/n,.002,.49,inset)
   }
  }
 }
 let start=null;
 const rc=new T.Raycaster();
 canvas.addEventListener('pointerdown',e=>{start=e.isPrimary?[e.clientX,e.clientY]:null});
 canvas.addEventListener('pointerup',e=>{
  if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;
  const r=canvas.getBoundingClientRect();
  rc.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
  const hit=rc.intersectObjects(devices.children,true)[0];if(hit)pick(hit.object.userData.slot);start=null
 });
 const airColor=0x48ddff,extract=0xffaa45;
 const lines=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.55,depthWrite:false,toneMapped:false});
 const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
 const ctx=sprite.getContext('2d'),rad=ctx.createRadialGradient(32,32,0,32,32,32);
 rad.addColorStop(0,'#ffffff');rad.addColorStop(.29,'#ffffff');rad.addColorStop(.5,'#ffffff94');rad.addColorStop(1,'#ffffff00');ctx.fillStyle=rad;ctx.fillRect(0,0,64,64);
 const dots=new T.PointsMaterial({map:new T.CanvasTexture(sprite),vertexColors:true,sizeAttenuation:false,size:8,transparent:true,depthWrite:false,toneMapped:false});
 const trails=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.98,depthWrite:false,toneMapped:false});
 let tracks=[],trail,tails;
 function paths(list){
  air.children.forEach(m=>m.geometry.dispose());air.clear();
  tracks=[];const pathPos=[],pathColors=[];
  const cold=new T.Color(airColor),hot=new T.Color(extract);
  list.forEach((points,i)=>{
   if(i%3)return;
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.25);
   const pts=curve.getSpacedPoints(125);tracks.push(pts);
   for(let n=1;n<pts.length;n++){
    for(let p of [pts[n-1],pts[n]]){
     pathPos.push(...p.toArray());pathColors.push(...(p.y>127?hot:cold).toArray())
    }
   }
  });
  const attr=arr=>new T.Float32BufferAttribute(arr,3);
  const geom=new T.BufferGeometry();geom.setAttribute('position',attr(pathPos));geom.setAttribute('color',attr(pathColors));
  air.add(new T.LineSegments(geom,lines));
  trail=new T.BufferGeometry();trail.setAttribute('position',attr(new Float32Array(tracks.length*9)));trail.setAttribute('color',attr(new Float32Array(tracks.length*9)));
  const pt=new T.Points(trail,dots);pt.frustumCulled=false;air.add(pt);tails=new T.BufferGeometry();tails.setAttribute("position",attr(new Float32Array(tracks.length*18)));tails.setAttribute("color",attr(new Float32Array(tracks.length*18)));const strokes=new T.LineSegments(tails,trails);strokes.frustumCulled=false;air.add(strokes)
 }
 const cold=new T.Color(airColor),hot=new T.Color(extract),point=new T.Vector3();
 function tick(){
  if(!trail)return;
  const {position,color}=trail.attributes;
  tracks.forEach((pts,i)=>{
   for(let j=0;j<3;j++){
    let k=((time*(.32+i%4*.04)+i*.618034+j/3)%1)*125;
    point.lerpVectors(pts[Math.floor(k)],pts[Math.floor(k)+1],k%1);
    const c=point.y>127?hot:cold;
    position.setXYZ(i*3+j,point.x,point.y,point.z);
    color.setXYZ(i*3+j,c.r,c.g,c.b);const offset=(i*3+j)*2,prev=pts[Math.max(0,Math.floor(k)-3)];tails.attributes.position.setXYZ(offset,point.x,point.y,point.z);tails.attributes.position.setXYZ(offset+1,prev.x,prev.y,prev.z);tails.attributes.color.setXYZ(offset,c.r,c.g,c.b);tails.attributes.color.setXYZ(offset+1,.08,.19,.23)
   }
  });
  position.needsUpdate=color.needsUpdate=tails.attributes.position.needsUpdate=tails.attributes.color.needsUpdate=true
 }
 function speed(p,v){
  power=p;score=v;air.visible=show&&p>0;
  const moving=run && power>0;
  const label=moving?'Pausar animación':'Animar aire';
  const message=!power?'Extractor apagado':!show?'Trayectorias ocultas':!run?'En pausa':motionPreference.matches?'Activa · movimiento suave':'Activa';
  if($('motionLabel').textContent!==label)$('motionLabel').textContent=label;
  if($('motionStatus').textContent!==message)$('motionStatus').textContent=message;
  $('motionIcon').setAttribute('d',moving?'M9 5v14m6-14v14':'m8 5 11 7-11 7z');
  $('pause').disabled=!power;
  $('helper').textContent=power===0?'Extractor apagado':!run?'Animación pausada':'Arrastra para girar · Toca un equipo';
  redraw()
 }
 $('air').onclick=()=>{show=!show;$('air').setAttribute('aria-pressed',String(show));speed(power,score)};
 $('pause').onclick=()=>{run=!run;if(run&&!show){show=true;$('air').setAttribute('aria-pressed','true')}speed(power,score)};
 motionPreference.addEventListener('change',()=>speed(power,score));
 function rack(a,k,list){
  conf=a;devices.clear();
  for(let [id,e] of Object.entries(a))device(id,e);
  select(k);paths(list);tick();redraw()
 }
 let prev=0;
 function draw(ms){
  requestAnimationFrame(draw);
  if(document.hidden||ms-prev<30)return;
  const dt=Math.min(.055,(ms-prev)/1000);prev=ms;
  orbit.update();
  if(run&&power){
   const pace=motionPreference.matches?.32:1;
   for(let m of blades)m.rotation.y-=power*.055*dt*pace;
   time+=score/60*dt*pace;
   if(air.visible)tick();redraw()
  }
  if(dirty){renderer.render(scene,camera);dirty=false}
 }
 requestAnimationFrame(draw);return {rack,select,home,speed}
}
