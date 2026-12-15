import * as THREE from 'three';
import {finish,group,put,block,post,ring,oval,stamp,weld,tau,seedRandom} from './carving.js';
import {craft,pillar,lantern,hall,streamer,flutter,shrineLights} from './architecture.js';
import {skyDome,glow,softSpot,contacts} from './atmosphere.js';

function altar(parent,p){
  const stone=finish('#83a7b4','marble',[2,2],{roughness:.39,metalness:.18,bump:.42});
  const floor=finish('#adcdda','stone',[5,7],{roughness:.55,bump:.55,gain:1.22});
  const fixed=group(parent),ao=[];
  block(fixed,p.stone,0,-.46,2.1,11.8,1.26,15.2);
  const paving=put(fixed,new THREE.PlaneGeometry(11.8,15.2),floor,0,.177,2.1);
  paving.rotation.x=-Math.PI/2;
  // Polished processional way and inlaid sun disk.
  for(let i=0;i<10;i++)block(fixed,stone,0,.145,8.95-i*1.54,3.64,.091,1.527);
  for(const s of [-1,1])for(const dx of [1.86,1.97,4.81])block(fixed,p.gold,s*dx,.192,2.1,.045,.014,15.2);
  for(const [r,y,m] of [[3.32,.193,p.bronze],[2.96,.2,stone],[2.61,.208,p.mask]]){
    stamp(fixed,m,0,y,1,r).rotation.x=-Math.PI/2;
  }
  for(const r of [2.6,2.67,2.97,3.25,3.33])ring(fixed,p.gold,0,.212,1,r,.024,128).rotation.x=Math.PI/2;
  for(let i=0;i<72;i++){
    const a=i*tau/72;
    block(fixed,p.gold,Math.sin(a)*2.81,.216,1+Math.cos(a)*2.81,.038,.018,i%3?.1:.235).rotation.y=a;
  }
  for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const z=-5.3+i*1.47;
      post(fixed,p.stone,s*5.56,.68,z,.19,1.02,.17,8);
      post(fixed,p.gold,s*5.56,1.19,z,.21,.08,.22,8);
      oval(fixed,p.bronze,s*5.56,1.32,z,.154,.21,.154);
    }
    for(const h of [.45,.97])block(fixed,p.stone,s*5.56,h,2.1,.21,.14,14.9);
    for(const z of [-4.36,3.42,9.1]){
      ao.push([s*5.16,z,4.8,4.8,.2]);
      pillar(fixed,p,s*5.16,.18,z,10,.57);
      post(fixed,p.bronze,s*5.16,10.61,z,.98,1.12,.55,12);
      block(fixed,p.gold,s*5.16,7.85,z,3.5,.12,.13);
    }
    for(const z of [-3.24,.25,4.7,7.95]){
      const x=s*(z>4?2.27:3.96);
      ao.push([x,z,2.31,2.31,.201]);
      lantern(fixed,p,x,.195,z,1.06);
      shrineLights(parent,x,1.42,z);
    }
  }
  weld(fixed);contacts(parent,ao,.98);
}

function dial(root,p){
  const wheel=group(root,0,4.35,-10.6);
  for(const r of [3.38,3.5,4.08,4.18]){
    ring(wheel,p.gold,0,0,0,r,.038,128);
  }
  put(wheel,new THREE.RingGeometry(3.55,4.04,128),p.bronze);
  for(let i=0;i<60;i++){
    const a=i*tau/60,r=i%5?3.96:3.72;
    const ray=block(wheel,p.gold,Math.sin(a)*r,Math.cos(a)*r,.08,i%5?.038:.115,i%5?.3:.99,.095);
    ray.rotation.z=-a;
    if(i%5===0)oval(wheel,p.light,Math.sin(a)*3.76,Math.cos(a)*3.76,.15,.09,.09,.07,8);
  }
  return weld(wheel);
}

export function buildHeavenScene(){
  const root=new THREE.Group();root.name='heaven';
  skyDome(root,true);
  const p=craft(true),flags=[],rand=seedRandom(441);
  const ice=new THREE.MeshBasicMaterial({color:new THREE.Color(.55,1.5,2.1),transparent:true,opacity:.78,depthWrite:false});
  altar(root,p);
  hall(root,p,0,-.7,-18,1.76,true);
  for(const side of [-1,1]){
    for(const z of [-4.36,3.42])streamer(root,p,side*4.08,7.78,z,1.05,5.9,z+side,flags);
    for(const z of [-1.5,-8.4]){
      const stand=group(root,side*9.7,-7,z);
      post(stand,p.stone,0,3.2,0,.88,7,1.51,12);
      pillar(stand,p,0,6.7,0,12,.77);weld(stand);
    }
  }
  const path=group(root);
  for(const r of [2.66,3.32])ring(path,ice,0,.23,1,r,.018,128).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){
    const m=group(path,0,.208,4.9+i*.69);
    for(const s of [-1,1])block(m,ice,s*.135,0,0,.062,.018,.35).rotation.y=s*.88;
  }
  const bridge=group(root);
  for(let i=0;i<6;i++){
    const slab=group(bridge,0,-.16,-6.72-i*2.49);
    block(slab,p.stone,0,0,0,4.5,.69,2.39);
    for(const side of [-1,1])block(slab,p.bronze,side*2,.36,0,.4,.035,2.38);
    weld(slab);
  }
  const seal=group(root,0,2.73,-3.42);
  for(const r of [2.18,2.25,2.92])ring(seal,p.light,0,0,0,r,.013,100);
  const sunGlyph=group(seal);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    block(sunGlyph,p.light,2.5*Math.cos(a),2.5*Math.sin(a),0,.021,i%3?.19:.52,.04).rotation.z=a+Math.PI/2;
  }
  weld(sunGlyph);
  const horizon=dial(root,p),offerAnchor=group(root,0,2.67,-1.9);
  const aura=new THREE.PointLight('#ffb45f',0,16,1.6);aura.position.copy(offerAnchor.position);root.add(aura);
  const guideLight=new THREE.PointLight('#97ddff',6,14,1.5);guideLight.position.set(0,1.8,1);root.add(guideLight);
  glow(root,-18,10,-24,47,'#ffc270',.3);
  glow(seal,0,0,.2,10,'#ffad52',.42);
  const starPositions=[];
  for(let i=0;i<520;i++)starPositions.push((rand()-.5)*39,rand()*14,(rand()-.6)*43);
  const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3)),new THREE.PointsMaterial({color:new THREE.Color(2,1.5,.66),size:.082,map:softSpot(),transparent:true,opacity:.84,depthWrite:false}));
  root.add(stars);
  const wind=group(root),windMaterial=new THREE.LineBasicMaterial({color:'#d9f8ff',transparent:true,opacity:0});
  for(let i=0;i<16;i++){
    const x=(i%2?1:-1)*(2.2+i%5*.7),y=.4+i%4*.65;
    wind.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,y,0),new THREE.Vector3(x,y+.08,-1.9)]),windMaterial));
  }
  seal.visible=offerAnchor.visible=false;
  return {root,bridge,flags,stars,seal,sunGlyph,offerAnchor,aura,path,horizon,guideLight,wind,windMaterial,ice,bridgeDrop:0};
}

export function updateHeaven(h,dt,time,{offering=false,claim=0,departing=false,edgeApproach=0}={}){
  flutter(h.flags,time);
  h.stars.rotation.y=-time*.021;h.stars.position.y=Math.sin(time*.65)*.41;
  h.seal.visible=h.offerAnchor.visible=offering;
  h.seal.rotation.z=time*.045;h.sunGlyph.rotation.z=-time*.12;
  h.aura.intensity=offering?7+Math.sin(time*2)*2+claim*18:departing?3:0;
  h.ice.opacity=.72+.24*Math.sin(time*2.2);
  h.horizon.rotation.z=time*.026;h.guideLight.intensity=departing?9:5;
  h.windMaterial.opacity=edgeApproach*.28;
  h.wind.children.forEach((m,i)=>m.position.z=-1-((time*6+i*1.7)%15));
  if(departing){
    h.bridgeDrop+=dt;
    h.bridge.children.forEach((slab,i)=>{const t=Math.max(0,h.bridgeDrop-i*.075);slab.position.y=-.16-t*t*8;slab.rotation.x=t*.24;});
    if(h.bridgeDrop>3)h.bridge.visible=false;
  }
}

export function disposeHeaven(heaven){
  const geometries=new Set(),materials=new Set();
  heaven.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());heaven.root.removeFromParent();
}
