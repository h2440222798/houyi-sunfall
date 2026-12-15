import * as THREE from 'three';
import {WarningLayer,WARNING_PALETTES} from './warnings.js';

import {finish,group,lit,oval,stamp,ring as torus} from './carving.js';
import {carveGiant,dragonHead,serpentNeck} from './beasts.js';
import {sculptBird,flexPlumage} from './sunbird.js';
import {glow,contacts} from './atmosphere.js';

export function buildZaochi(){
  const root=new THREE.Group();root.name='chouhua-encounter';root.visible=false;
  const actor=new THREE.Group();root.add(actor);
  const body=new THREE.Group();actor.add(body);
  const {legs,arms,spear}=carveGiant(body);
  contacts(actor,[[0,0,8,6,-.046],...legs.map(leg=>[leg.position.x,.2,3.6,4.1,-.045])],.91);
  const weakAnchor=new THREE.Group();weakAnchor.position.set(0,6.26,1.17);body.add(weakAnchor);
  const weak=oval(weakAnchor,lit('#ffdc82',2.35),0,0,0,.52,.46,.35,28);
  glow(weak,0,0,.56,4,'#ff9732');
  const ring=torus(weakAnchor,lit('#ffd667',2),0,0,.14,.684,.034);
  const guard=group(weakAnchor);
  stamp(guard,finish('#fff2c2','bronze',1,{metalness:.56,roughness:.4}),0,0,.126,.476);
  torus(guard,finish('#b67625','marble'),0,0,.127,.47,.032);
  const weakLight=new THREE.PointLight('#ffd780',0,11,2);weakAnchor.add(weakLight);
  const torsoAnchor=new THREE.Group();torsoAnchor.position.set(0,3.4,0);body.add(torsoAnchor);
  const headAnchor=new THREE.Group();headAnchor.position.set(0,5.85,0);body.add(headAnchor);
  const warningLayer=new WarningLayer(root);
  const targets=[{kind:'weak',anchor:weakAnchor,radius:.78},{kind:'body',anchor:torsoAnchor,radius:2.15},{kind:'head',anchor:headAnchor,radius:1.12}].map(t=>({...t,group:{position:new THREE.Vector3()}}));
  return {root,actor,body,legs,arms,spear,weak,ring,guard,weakLight,warningLayer,targets,dustTime:0};
}

export function updateZaochi(view,boss,time){
  view.actor.position.set(boss.position.x,.4,boss.position.z);view.actor.rotation.y=boss.facing;
  const running=boss.phase==='charge'||boss.phase==='retreat',open=boss.vulnerable;
  view.body.rotation.x=boss.phase==='windup'?.13:boss.phase==='charge'?.22:open?.16:0;
  view.body.rotation.z=boss.phase==='defeated'?-Math.min(1,boss.defeatTime/1.4)*1.42:0;
  view.body.position.y=boss.phase==='defeated'?-Math.min(1,boss.defeatTime/1.4)*.1:running?Math.abs(Math.sin(time*14))*.14:Math.sin(time*2)*.035;
  view.legs.forEach((leg,i)=>{
    const stride=Math.sin(time*14+i*Math.PI);
    leg.rotation.x=running?stride*.4:0;
    leg.position.y=2.097-(boss.phase==='defeated'?0:view.body.position.y)
      +(running?Math.max(0,Math.cos(time*14+i*Math.PI))*.29-.17*stride*stride:0);
  });
  view.arms[0].rotation.x=running?-.35:open?.2:-.35+Math.sin(time*1.72)*.065;
  view.arms[0].rotation.z=-.23;
  view.arms[1].rotation.z=.16;
  view.arms[1].rotation.x=boss.phase==='charge'?-Math.PI/2:boss.phase==='windup'?-.65:open?-.25:0;
  view.weak.visible=open;view.ring.visible=open;view.guard.visible=!open&&boss.phase!=='defeated';
  view.weak.scale.setScalar(.51+Math.sin(time*5)*.03);view.ring.rotation.z=time*.65;view.weakLight.intensity=open?5:0;
  view.warningLayer.update(boss.warnings,time);
  view.actor.updateMatrixWorld(true);
  for(const target of view.targets)target.anchor.getWorldPosition(target.group.position);
}

const makeTarget=(kind,anchor,radius,extra={})=>({kind,anchor,radius,active:true,group:{position:new THREE.Vector3()},...extra});
// Each neck disturbs the pool locally. Foamy highlights break into arcs
// as the wave fronts cross, fading back into the water at the outer edge.
function wake(parent,clock,seed){
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,seed:{value:seed},strength:{value:1}},
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform float clock,seed,strength;
      void main(){
        float t=clock*2.4+seed;
        float r=length(p), phase=r*13.-t*2.5;
        float drift=sin(p.x*7.+p.y*5.+t)*.54+sin(p.x*12.-p.y*5.-t)*.36;
        float ridges=pow(.5+.5*cos(phase+drift),8.);
        float glint=.5+.5*sin(p.x*5.+p.y*9.+drift*2.+t);
        float foam=(ridges*(.32+.64*glint)+.25*glint)*(1.-smoothstep(1.,2.95,r));
        gl_FragColor=vec4(vec3(.55,.89,.79),strength*foam*.74);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const disc=new THREE.Mesh(new THREE.PlaneGeometry(6,6),mat);
  disc.rotation.x=-Math.PI/2;disc.renderOrder=1;parent.add(disc);return disc;
}

export function buildJiuying(){
  const root=new THREE.Group();root.name='xiongshui-encounter';root.visible=false;
  const water=new THREE.Mesh(new THREE.CircleGeometry(24.5,96),finish('#436764','marble',7,{metalness:.5,roughness:.24,transparent:true,opacity:.68,depthWrite:false}));water.rotation.x=-Math.PI/2;water.position.set(0,.348,-3);root.add(water);
  const pit=new THREE.Mesh(new THREE.CircleGeometry(10.6,64),finish('#163a37','rock',6,{roughness:.23,metalness:.46}));pit.rotation.x=-Math.PI/2;pit.position.set(0,.351,-12);root.add(pit);
  const ripples=[];
  for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.RingGeometry(9.8+i*.35,9.84+i*.35,96),new THREE.MeshBasicMaterial({color:'#59a99a',transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(0,.358+i*.002,-12);root.add(r);ripples.push(r);}
  const heads=[],targets=[],clock={value:0};
  for(let i=0;i<3;i++){
    const skin=finish(['#ffd0a4','#99f4ee','#c8ffe6'][i],'scales',1,{gain:1.6,metalness:.23,roughness:.4});
    const neck=serpentNeck(root,skin);
    const head=group(root);
    dragonHead(head,skin,i);
    const anchor=group(head,0,.1,1.58);
    const weak=oval(anchor,lit('#ffcd66',2.5),0,0,0,.53,.53,.53,24);
    glow(weak,0,0,.7,4,'#ffc754',.8);
    const ring=torus(anchor,lit('#ffe1a8',1.65),0,0,.32,.77,.031);
    const guard=oval(anchor,finish('#ae2913','scales',1,{metalness:.53,roughness:.25,emissive:'#ff300a',emissiveIntensity:.35}),0,-.24,.048,.365,.365,.365,28);
    guard.material.emissiveMap=guard.material.map;
    glow(guard,0,0,1.18,7,'#ff3911',.74);
    weak.position.y=-.2;ring.position.y=-.152;
    targets.push(makeTarget('weak',anchor,.91,{headIndex:i}),makeTarget('head',head,1.3,{headIndex:i}));
    heads.push({head,neck,weak,ring,guard,foam:wake(root,clock,i*4.1)});
  }
  return {root,heads,targets,water,ripples,clock,warningLayer:new WarningLayer(root)};
}

export function updateJiuying(view,boss,time,player={x:0,z:10}){
  view.clock.value=time;
  let emergence=boss.phase==='submerge'?Math.max(0,1-boss.elapsed/.3):boss.phase==='rising'?Math.min(1,boss.elapsed/.8):boss.phase==='intro'?Math.min(1,boss.elapsed/1.2):1;
  if(boss.phase==='defeated')emergence=Math.max(0,1-boss.defeatTime);
  view.heads.forEach((v,i)=>{
    const h=boss.activeHeads[i],death=h.hp===0?Math.max(0,1-(boss.clock-h.defeatedAt)/.55):1,visible=death*emergence>.01;
    v.head.visible=visible;v.neck.mesh.visible=visible;
    v.head.scale.setScalar(Math.max(.01,death));
    const end=new THREE.Vector3(h.position.x,h.position.y*emergence*death,h.position.z),base=new THREE.Vector3(h.base.x*.65,-.96,-12);
    const mid=base.clone().lerp(end,.42).add(new THREE.Vector3(Math.sin(time+i)*.5,1.2,-1.3));
    const upper=base.clone().lerp(end,.77).add(new THREE.Vector3(0,.8,-.65));
    if(visible)v.neck.bend(base,mid,upper,end);
    v.foam.position.lerpVectors(base,mid,1.32/(mid.y-base.y));
    v.foam.position.y=.366;v.foam.visible=visible;
    v.foam.material.uniforms.strength.value=Math.sqrt(death*emergence);
    v.head.position.copy(end);v.head.rotation.y=Math.atan2(player.x-end.x,player.z-end.z);
    const open=h.vulnerable&&boss.phase==='active';v.weak.visible=open;v.ring.visible=open;v.guard.visible=!open;
    v.weak.scale.setScalar(.53+Math.sin(time*5+i)*.035);v.ring.rotation.z=time*.7;v.guard.rotation.y=time*.72;
    v.guard.material.emissiveIntensity=h.state==='Attack'?7:h.state==='Telegraph'?3+.6*Math.sin(time*9):1;
  });
  const map=view.water.material.normalMap;
  if(map)map.offset.set(.012*time,.014*time);
  view.ripples.forEach((r,i)=>{r.scale.setScalar(1+Math.sin(time*1.2+i)*.025);r.material.opacity=.15+Math.sin(time*2+i)*.05;});
  view.root.updateMatrixWorld(true);
  for(const t of view.targets){t.anchor.getWorldPosition(t.group.position);t.active=boss.phase==='active'&&boss.activeHeads[t.headIndex].hp>0;}
  view.warningLayer.update(boss.warnings,time);
}

// The sky bird is built from this body, so the palette is a parameter: a dive
// from the air must not read as the same red as a beast charging on the ground.
export function buildDafeng(palette=WARNING_PALETTES.boss){
  const root=new THREE.Group();root.name='qingqiu-encounter';root.visible=false;
  const actor=new THREE.Group();root.add(actor);
  const bird=sculptBird(actor,palette===WARNING_PALETTES.jinwu);
  const {core,wings}=bird;
  const guard=torus(actor,new THREE.MeshBasicMaterial({color:'#a7eaff',transparent:true,opacity:.31,depthWrite:false}),0,0,0,2.44,.026,88);
  guard.rotation.x=1.21;
  const tether=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:'#e5d2a0'}));tether.frustumCulled=false;root.add(tether);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.55,.08,6,24),new THREE.MeshBasicMaterial({color:'#ffe8a6'}));anchor.rotation.x=Math.PI/2;root.add(anchor);
  const targets=[makeTarget('weak',core,1.3),makeTarget('body',actor,1.6),...wings.map(w=>{const p=new THREE.Group();p.position.x=w.position.x>0?2.8:-2.8;w.add(p);return makeTarget('wing',p,2);})];
  return {root,actor,...bird,guard,tether,anchor,targets,warningLayer:new WarningLayer(root,palette)};
}

export function updateDafeng(view,boss,time){
  const down=boss.phase==='pulled',dead=boss.phase==='defeated';
  view.actor.position.set(boss.position.x,boss.position.y-(dead?Math.min(boss.position.y-1,boss.defeatTime*6):0),boss.position.z);
  view.actor.rotation.set(down?.12:0,boss.facing,down?0:Math.sin(time*1.6)*.12);
  view.wings.forEach((w,i)=>{w.rotation.z=(i===0?-1:1)*(down||dead?-.25:Math.sin(time*(boss.phase==='low'?4:6))*.45);});
  flexPlumage(view,time,boss.phase==='low'?4:6,down||dead);
  view.weak.material.color.set(boss.vulnerable?'#ffe7a0':'#9c9b74');view.ring.visible=boss.vulnerable;view.guard.visible=!boss.vulnerable&&!dead;
  view.guard.rotation.set(1.27+.086*Math.sin(time*2.4),.16*Math.cos(time*1.2),time*.4);view.ring.rotation.z=time;
  view.tether.visible=view.anchor.visible=!!boss.ropeAnchor&&!dead;
  if(view.tether.visible){const a=boss.ropeAnchor,p=view.tether.geometry.attributes.position;a&&p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,boss.position.x,boss.position.y,boss.position.z);p.needsUpdate=true;view.anchor.position.set(a.x,a.y,a.z);}
  view.actor.updateMatrixWorld(true);for(const t of view.targets){t.anchor.getWorldPosition(t.group.position);t.active=!dead;}
  view.warningLayer.update(boss.warnings,time);
}

const views={zaochi:[buildZaochi,updateZaochi],jiuying:[buildJiuying,updateJiuying],dafeng:[buildDafeng,updateDafeng]};
export function buildBossView(id){return views[id][0]();}
export function updateBossView(view,boss,time,player){views[boss.id][1](view,boss,time,player);}
