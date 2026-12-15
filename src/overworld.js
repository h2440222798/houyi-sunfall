import * as THREE from 'three';
import {group,finish,put,block,post,form,stamp,oval,weld,tau,ring,scatter,surface,seedRandom} from './carving.js';
import {craft,roof,hall,streamer,flutter,shrineLights,lantern} from './architecture.js';
import {contacts} from './atmosphere.js';
import {wilds,crag} from './wilderness.js';
import {villager,animateVillager} from './villagers.js';

export const WORLD_RADIUS=185;
export const VILLAGE_RADIUS=25;
export const REGION_LOCATIONS={zaochi:{x:-99,z:-82,label:'畴华之野',enemy:'凿齿',color:'#b68854'},jiuying:{x:105,z:-78,label:'凶水',enemy:'九婴',color:'#80b9a4'},dafeng:{x:10,z:126,label:'青丘之泽',enemy:'大风',color:'#d0b876'}};


function inscription(parent,text,x,y,z,width,height,angle=0){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=176;
  const ctx=canvas.getContext('2d');
  ctx.font='bold 105px KaiTi, STKaiti, SimSun, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#180d07';ctx.fillText(text,385,98,711);
  ctx.fillStyle='#ffdc91';ctx.fillText(text,384,92,711);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const sign=put(parent,new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
  sign.rotation.y=angle;
}

function cottage(parent,p,x,z,width,depth,yaw,index){
  const root=group(parent,x,.34,z);root.rotation.y=yaw;
  const w=width/2,d=depth/2;
  block(root,p.stone,0,.22,0,width+.28,.42,depth+.25);
  block(root,p.plaster,0,1.73,0,width,2.9,depth);
  for(const side of [-1,1]){
    for(const k of [-1,-.35,.35,1])post(root,p.dark,w*k,1.68,side*d,.106,3.36,.13,10);
    for(const y of [.42,2.63,3.03]){
      block(root,p.wood,0,y,d*side,width+.37,.13,.19);
      block(root,p.wood,w*side,y,0,.18,.13,depth);
    }
    block(root,p.wood,w*side,1.47,0,.17,2.84,.14);
    block(root,p.dark,w*.64*side,1.79,d+.042,1.15,1.1,.093);
    for(let j=0;j<5;j++)block(root,p.wood,w*.64*side+(j-2)*.22,1.77,d+.107,.048,1.08,.044);
    for(const y of [1.22,1.76,2.34])block(root,p.wood,w*.64*side,y,d+.12,1.37,.075,.082);
    post(root,p.dark,w*.88*side,1.52,d+.75,.101,3.15,.093,10);
    block(root,p.dark,w*.88*side,2.69,d+.65,.14,.14,1.52).rotation.x=-.44;
    if(side===1||index%2===0){
      const lx=side*w*.84;
      post(root,p.dark,lx,2.76,d+1,.024,.55);
      oval(root,p.cloth,lx,2.25,d+1,.228,.34,.228);
      for(const y of [1.99,2.51])post(root,p.gold,lx,y,d+1,.162,.044);
      post(root,p.cloth,lx,1.84,d+1,.019,.3,.048,8);
    }
  }
  for(let j=0;j<7;j++)block(root,p.dark,(j-3)*.22,1.44,d+.022,.212,2.18,.131);
  for(const side of [-1,1])ring(root,p.gold,side*.132,1.37,d+.14,.075,.018,16);
  block(root,p.wood,0,2.51,d+.19,1.85,.14,.42);
  block(root,p.stone,0,.108,d+.68,2.48,.21,1.25);
  block(root,p.stone,0,.26,d+.42,2.25,.16,.91);
  for(let i=0;i<13;i++)block(root,p.wood,(i-6)*width/13,3.16,.14,.088,.11,depth+2.05);
  roof(root,p,3.38,width+2.22,depth+2.51,1.95+index%2*.32,index%3!==1);
  for(const side of [-1,1])for(const y of [.39,.89])block(root,p.wood,side*(w-.63),y,d+1.67,1.37,.08,.08);
  for(let i=0;i<4;i++)post(root,p.dark,(i%2?1:-1)*(w-(i>1?1.24:0)),.54,d+1.67,.065,1.15,.052,8);
  return weld(root);
}

function urn(root,p,x,z,scale){
  const jar=group(root,x,.33,z);jar.scale.setScalar(scale);
  form(jar,p.pottery,[[0,.26],[.08,.31],[.5,.49],[.81,.456],[.91,.389],[1,.26],[1.14,.265],[1.17,.31],[1.22,.298],[1.22,.218],[1.07,.21],[.76,.33]],32);
  for(const y of [.92,1.015,1.17])ring(jar,p.dark,0,y,0,y<1?.39:.274,.026,32).rotation.x=Math.PI/2;
  post(jar,p.dark,0,.88,0,.25,.046);
}

function buildVillage(parent,p,random,flags){
  const collisions=[],ao=[];
  p.pottery=finish('#85432d','marble',1,{roughness:.44});
  const houses=[[-15,7,5,5,1.96],[15,7,5.5,5,-1.79],[-21,-4,5.5,5,1.1],[1,-17,6,5,0],[21,-2,5.5,4.5,-.9],[-9,17,5,4.5,2.8],[19,18,5.5,5,-2.4]];
  houses.forEach(([x,z,w,d,a],i)=>{
    if(i===3){
      const central=hall(parent,p,x,.36,z,.91);
      for(const s of [-1,1])streamer(central,p,s*3.38,5.5,1.94,.68,3.23,s,flags);
      inscription(central,'有 穷 村',0,6,1.78,2.96,.99);
    }else cottage(parent,p,x,z,w,d,a,i);
    ao.push([x,z,w*2.55,d*2.55]);
    collisions.push({type:'circle',x,z,radius:Math.hypot(w,d)*.5+.18});
  });
  const yard=group(parent);
  for(const [x,z] of [[-11,7],[-16,12],[14,11],[3,-13],[-8,-3],[8,-6],[-12,2]]){
    ao.push([x+.3,z+.26,4,3.96]);
    urn(yard,p,x,z,1);
    urn(yard,p,x+.89,z+.34,.7);
    urn(yard,p,x+.42,z+.87,.48);
  }
  for(const s of [-1,1]){
    for(const z of [-5.5,-11.6,9.2]){
      const x=s*(z===-5.5?4.05:5.64);
      ao.push([x,z,2.27]);
      lantern(yard,p,x,.37,z,.93);shrineLights(parent,x,1.43,z,.62);
    }
    const x=s*5.05;
    post(yard,p.wood,x,3.35,-10,.114,6.4,.075);
    block(yard,p.wood,x,6.18,-10,1.94,.082,.11);
    post(yard,p.gold,x,6.68,-10,.161,.5,.004);
    streamer(parent,p,x,6.16,-10,1.59,3.74,s,flags);
  }
  for(const [x,z,yaw] of [[-8,-14,.26],[10,-14,-.47],[-14,-1,1.1],[14,1,-1.04],[8,14,.14],[-6,12,-.42]]){
    const fence=group(yard,x,.35,z);fence.rotation.y=yaw;
    for(let j=0;j<6;j++){
      const h=1+random()*.22;
      post(fence,p.wood,j*.87-2.17,h/2,0,.066,h,.08,7).rotation.z=(random()-.5)*.16;
    }
    for(const h of [.43,.89])block(fence,p.wood,0,h,.087,5.18,.103,.081);
  }
  for(const s of [-1,1])post(yard,p.wood,s*3.35,2.55,20.5,.244,4.98,.213);
  block(yard,p.dark,0,4.51,20.5,8,.42,.63);
  block(yard,p.wood,0,4.08,20.5,4.2,1.04,.45);
  roof(group(yard,0,0,20.5),p,5.04,9.3,2.2,1.03);
  weld(yard);
  inscription(parent,'有 穷 村',0,4.1,20.25,4,1.12,Math.PI);
  const npcs=[villager(parent,'elder',-6,1,p),villager(parent,'hunter',8,-4,p)];
  for(const {root} of npcs)ao.push([root.position.x,root.position.z,2.02,1.56]);
  contacts(parent,ao,.94);
  return {collisions,npcs};
}

function route(root,id,region,p,roadMaterial,random,flags){
  const {x,z}=region,length=Math.hypot(x,z),a=Math.atan2(x,z),dx=x/length,dz=z/length;
  const road=surface(8,112,(u,v,i,j)=>{
    const d=length*v,w=(.5-u)*(7+.64*Math.sin(19*v)+.34*Math.sin(58*v)+.59*random());
    return [dx*d+dz*w,.323,dz*d-dx*w,u*1.4,v*length/5.7];
  });
  // Soft crumbling shoulders keep the transition to the parched ground irregular.
  const colors=[];
  for(let i=0;i<road.attributes.position.count;i++){
    const edge=Math.min(i%9,8-i%9);
    colors.push(1,1,1,edge===0?0:edge===1?.5+random()*.25:1);
  }
  road.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  put(root,road,roadMaterial).castShadow=false;
  const details=group(root);
  for(let d=22;d<length-19;d+=7){
    for(const s of [-1,1]){
      const w=s*3.72;
      const marker=block(details,p.stone,dx*d+dz*w,.29,dz*d-dx*w,.58,.23,1.26);
      marker.rotation.set(random()*.14,a+(random()-.5)*.42,random()*.11);
    }
  }
  const gate=group(details,dx*30+dz*5.36,0,dz*30-dx*5.36);
  gate.rotation.y=Math.atan2(-gate.position.x,-gate.position.z);
  for(const s of [-1,1])post(gate,p.wood,1.65*s,2,0,.14,3.66,.116,10);
  block(gate,p.dark,0,3.15,0,4.64,1.05,.21);
  block(gate,p.wood,0,3.77,0,5.21,.18,.64);
  const loc=gate.position.clone();
  const sign=group(root,loc.x,0,loc.z);sign.rotation.y=gate.rotation.y;
  inscription(sign,region.label+' · '+region.enemy,0,3.15,.14,4.47,.97);
  weld(details);
  const arenaRoot=group(root,x,0,z);
  const water=id==='jiuying',wind=id==='dafeng';
  const mat=water?finish('#356562','marble',9,{roughness:.2,metalness:.27}):
    finish(wind?'#dfbc71':'#bb7953','mud',11);
  const arena=stamp(arenaRoot,mat,0,.343,0,25.1);arena.rotation.x=-Math.PI/2;
  const border=group(arenaRoot);
  const stacks=[];
  for(let i=0;i<22;i++){
    const angle=tau*i/22,px=Math.sin(angle)*28,pz=Math.cos(angle)*28;
    if(Math.cos(a-angle)<-.87)continue;
    const h=1.8+random()**2*(water?12:6);
    stacks.push([px,-h*.14,pz,1.72+random()*1.7,h,2.36,angle]);
    if(i%3===0){
      const f=group(border,px*.86,.29,pz*.86);f.rotation.y=angle;
      post(f,p.wood,0,3.46,0,.16,7,.087);
      block(f,p.wood,0,6.72,0,2.4,.1,.12);
      const flag=streamer(arenaRoot,p,px*.86,7,pz*.86,1.79,4.2,angle,flags);
      flag.rotation.y=angle;
    }
  }
  scatter(arenaRoot,crag(1),finish(water?'#5e9192':'#ca9881','rock'),stacks);
  weld(border);
  return {root:arenaRoot,arena,position:{x,z}};
}

export function buildOverworld(){
  const root=new THREE.Group();root.name='village-and-wilderness';
  const random=seedRandom(76139),p=craft(),flags=[],regions={};
  const groundMaterial=finish('#b59e89','mud',96,{bump:1.13});
  const desert=new THREE.PlaneGeometry(424,424,108,108);
  const colors=[],pos=desert.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getY(i);
    const tone=.72+.124*Math.sin(x*.21+z*.34)+.19*random()+.09*Math.cos(x*.64+z*.24);
    colors.push(tone,tone*.937+.065,tone*.89+.108);
  }
  desert.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  groundMaterial.vertexColors=true;
  const ground=put(root,desert,groundMaterial,0,.3,0);
  ground.castShadow=false;ground.rotation.x=-Math.PI/2;
  const plazaMaterial=finish('#f2dac8','stone',13,{gain:1.3,bump:1.12});
  const plaza=stamp(root,plazaMaterial,0,.36,0,21.6);
  plaza.rotation.x=-Math.PI/2;plaza.castShadow=false;
  const emblem=finish('#aa7853','crow',1,{metalness:.32,roughness:.66});
  stamp(root,emblem,0,.367,0,3.28).rotation.x=-Math.PI/2;
  for(const r of [3.28,3.37,3.78,20.95])ring(root,p.gold,0,.362,0,r,.027,144).rotation.x=Math.PI/2;
  const roadMaterial=finish('#ffeaca','dirt',1,{gain:2.95,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.4});
  for(const [id,loc] of Object.entries(REGION_LOCATIONS))regions[id]=route(root,id,loc,p,roadMaterial,random,flags);
  const village=buildVillage(root,p,random,flags);
  const landscape=wilds(root,random,REGION_LOCATIONS);
  return {root,regions,flags,ground,plaza,groundMaterial,plazaMaterial,roadMaterial,...village,...landscape};
}

export function updateOverworld(view,time,{renewal=0,camera=null}={}){
  const growth=THREE.MathUtils.smoothstep(renewal,0,1);
  for(const leaves of view.foliage)leaves.visible=growth>.01;
  view.shoots.visible=growth>.02;
  view.grow(growth);
  for(const npc of view.npcs)animateVillager(npc,time,camera);
  if(camera)for(const tile of view.patches){
    const {center,radius}=tile.boundingSphere;
    tile.visible=camera.position.distanceToSquared(center)<(83+radius)**2;
  }
  view.dust.time.value=time;
  view.dust.intensity.value=1-growth*.7;
  flutter(view.flags,time);
}

export function constrainOverworldPosition(position,collisions=[]){
  const radius=Math.hypot(position.x,position.z);if(radius>WORLD_RADIUS){position.x*=WORLD_RADIUS/radius;position.z*=WORLD_RADIUS/radius;}
  for(const shape of collisions){const dx=position.x-shape.x,dz=position.z-shape.z,d=Math.hypot(dx,dz),limit=shape.radius+.45;if(d<limit){position.x=shape.x+(d>.0001?dx/d:1)*limit;position.z=shape.z+(d>.0001?dz/d:0)*limit;}}
  return position;
}
