import {group,put,finish,lit,gilt,relief,oval,stroke,surface,ring,weld} from './carving.js';
import {glow,softSpot} from './atmosphere.js';
import * as THREE from 'three';

// A long flight feather has a bowed rachis, overlapping vanes and a fine lit rim.
function plume(parent,p,start,tip,w,curve,highlight){
  const [x,y,z]=start,[dx,dy,dz]=tip.map((n,i)=>n-start[i]);
  const length=Math.hypot(dx,dz)||1;
  function shape(s,t){
    const spread=w*(.04+.96*Math.pow(Math.sin(t*Math.PI),.64))*(1.12-.36*t);
    const h=Math.sin(Math.PI*t);
    return [
      x+t*dx+s*spread*dz/length,
      y+t*dy+curve*h+(.11-.08*Math.abs(s))*h+.29*s*spread,
      z+t*dz-s*spread*dx/length+.29*h,
    ];
  }
  put(parent,surface(4,10,(u,v)=>[...shape(u*2-1,v),.14*u+.14*(highlight?1:2),1-v*.68]),highlight?p.warm:p.feather);
  const spine=Array.from({length:7},(_,i)=>shape(0,i/6));
  stroke(parent,p.gold,spine,[.034,.019,.001],4,7);
  if(highlight)stroke(parent,p.light,Array.from({length:8},(_,i)=>shape(1,i/7)),[.005,.013,.024,.007],4,8);
}

function wingModel(actor,p,sign){
  const joint=group(actor,sign*.9,.5,0),coverts=group(joint);
  const quills=group(joint,sign*2.25,.28,.43);
  oval(coverts,p.feather,sign*1.128,.03,-.15,1.94,.377,1.16,24).rotation.z=sign*.1;
  stroke(coverts,p.gorget,[[sign*.18,.16,.892],[sign*1.021,.292,.98],[sign*2.34,.42,.99],[sign*3.07,.52,.67]],[.22,.257,.198,.01],12);
  for(let i=0;i<12;i++){
    const t=i/11,reach=3.67*Math.cos(t*1.31);
    const start=[sign*(-.615+.812*(1-t)),0,.2-.83*t];
    plume(quills,p,start,[sign*reach,1.68-1.92*t,1.55-5.09*t],.412,.09+t*.26,i%3===0||i===1);
  }
  for(let i=0;i<11;i++){
    const t=i/10;
    plume(coverts,p,[sign*(.15+t*2.56),.12,.075],[sign*(.43+t*3.073),-.45+.53*t,-2.426+.252*t],.295,.125,i%4===1);
  }
  for(let j=0;j<2;j++)for(let i=0;i<10;i++){
    const t=i/9;
    plume(coverts,p,[sign*t*2.2,j?.28:-.26,.812],[sign*(.58+t*2.74),j?.25:-.29,-1.713+.95*t],.27,j?.19:-.13,i%4===2);
  }
  weld(coverts);weld(quills);
  return {joint,quills};
}

export function sculptBird(actor,solar){
  const dark=finish(solar?'#dbad78':'#ccdacf','feather',[1.5,1],{gain:1.9,roughness:.44,metalness:.15,side:THREE.DoubleSide});
  const warm=finish(solar?'#ffbd59':'#b8f2ef','feather',1,{gain:3.56,roughness:.41,side:THREE.DoubleSide});
  const gold=solar?gilt():finish('#afd2cb','marble',1,{metalness:.45,roughness:.32});
  const gorget=solar?relief([2,1]):finish('#d0d5da','scales',[2,1],{roughness:.47});
  const light=lit(solar?'#ff7321':'#9dfff0',3.16);
  const p={gold,gorget,feather:dark,light,warm};
  const body=group(actor),wings=[],quills=[];
  const black=finish('#241a18','marble',1,{roughness:.31});
  if(solar){
    warm.emissive.set('#e44c0a');warm.emissiveIntensity=.19;
    dark.emissive.set('#812602');dark.emissiveIntensity=.07;
    glow(actor,0,.69,-.25,10,'#ff7024',.47);
  }
  oval(body,dark,0,.19,0,1.18,1.145,2.2,32);
  oval(body,gorget,0,.36,1.043,1.082,1.081,1.01,28);
  stroke(body,dark,[[0,.52,.62],[0,1.04,1.21],[0,1.34,1.81]],[.91,.704,.541],26);
  oval(body,dark,0,1.317,1.82,.671,.685,.852,28);
  // Curved beak and crest, slim feather tufts along the eye ridges.
  stroke(body,gold,[[0,1.32,2.127],[0,1.333,2.541],[0,1.247,2.902],[0,.994,3.17],[0,.744,3.17]],[.362,.293,.168,.084,.001],18,22);
  stroke(body,black,[[0,1.017,2.25],[0,1.033,2.597],[0,.928,3.098]],[.249,.174,.005],12);
  for(const sign of [-1,1]){
    oval(body,black,.428*sign,1.421,2.317,.252,.173,.184);
    oval(body,light,.451*sign,1.43,2.46,.128,.046,.064).rotation.z=sign*.42;
    oval(body,black,.452*sign,1.43,2.52,.024,.039,.009);
    stroke(body,gold,[[sign*.169,1.41,2.512],[sign*.468,1.598,2.349],[sign*.698,1.712,1.982],[sign*1.03,1.755,1.36]],[.06,.102,.094,.002]);
    for(let i=0;i<8;i++){
      const t=i/7;
      stroke(body,i%3?dark:gold,[[sign*.52,1.32,1.87],[sign*.692,1.29+t*.25,1.564],[sign*(.78+t*.55),.875+t*1.02,1.086-t*.51]],[.155,.125,.003],7);
    }
    for(let i=0;i<5;i++){
      const t=i/4;
      stroke(body,i%2?gold:warm,[[sign*.21,1.767,2.136],[sign*(.23+t*.2),1.944,1.424],[sign*(.39+t*.44),2.08+t*.36,.746],[sign*(.36+t*.89),2.99-t*.89,-.069-t*.59]],[.15,.115,.066,.002],8,13);
    }
    const {joint,quills:outer}=wingModel(actor,p,sign);
    wings.push(joint);quills.push(outer);
  }
  const tail=group(actor,0,.063,-1.55);
  for(let i=-5;i<=5;i++){
    const t=i/5;
    plume(tail,p,[t*.435,.125,.791],[t*1.959,.11+t*t*.6,(solar?-5.46:-3.463)+t*t*1.74],.367,-.46,i%2===0);
  }
  weld(tail);weld(body);
  const legs=[];
  for(const s of solar?[-1,0,1]:[-1,1]){
    const leg=group(actor,s*.552,-.449,s===0?.373:-.363);
    leg.name='talon';legs.push(leg);
    stroke(leg,gold,[[0,0,0],[s*.058,-.423,-.314],[s*.11,-.797,-.103]],[.156,.088,.078],10);
    oval(leg,dark,0,-.1,-.087,.238,.327,.261);
    for(let k=-1;k<=1;k++){
      stroke(leg,gold,[[s*.108,-.777,-.105],[s*.108+k*.095,-.85,.167],[s*.102+k*.164,-.931,.418]],[.071,.051,.024],8);
      stroke(leg,black,[[s*.106+k*.14,-.877,.296],[s*.112+k*.174,-.967,.457],[s*.118+k*.165,-1.104,.385]],[.046,.04,.002],8);
    }
    weld(leg);
  }
  const core=group(actor,0,-.25,1.55);
  const weak=oval(core,lit(solar?'#ffd875':'#f5d393',2.3),0,0,0,.68,.68,.68,28);
  for(const r of [.66,.73]){
    const band=ring(core,gold,0,0,.227,r,.044);
    band.rotation.x=-.23;
  }
  glow(weak,0,0,1,6,solar?'#ff9631':'#fff3b4',.67);
  const halo=ring(core,lit(solar?'#ffc258':'#acfff0',2),0,0,.3,.832,.024,68);
  const sparks=solar?embers(actor):null;
  return {core,wings,quills,tail,legs,weak,ring:halo,sparks};
}

function embers(parent){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(132*3),3));
  const particles=new THREE.Points(geometry,new THREE.PointsMaterial({
    map:softSpot(),size:.17,color:new THREE.Color(4.3,1.3,.08),
    blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
  }));
  particles.frustumCulled=false;
  parent.add(particles);
  return particles;
}

export function flexPlumage(view,time,rate,rest){
  if(view.sparks){
    const a=view.sparks.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const t=(i*.618+time*.39)%1;
      const side=i%2?1:-1,w=Math.sin(i*41)*1.92+3.16;
      a.setXYZ(i,side*w+.18*Math.sin(i+time),.5+side*w*view.wings[i%2?1:0].rotation.z+t*t*1.68+.21*Math.cos(i*7),1.09-5.6*t);
    }
    a.needsUpdate=true;
  }
  view.quills.forEach((part,i)=>{
    const s=i===0?-1:1;
    part.rotation.z=s*(rest?.08:Math.sin(time*rate-.81)*.255);
    part.rotation.y=s*(rest?.38:.09+Math.cos(time*rate)*.08);
  });
  view.tail.rotation.y=.125*Math.sin(time*1.63);
  view.tail.rotation.x=rest?.095:-.045+.085*Math.sin(time*rate-.38);
  view.legs.forEach((leg,i)=>leg.rotation.x=rest?.03:.81+.106*Math.sin(time*3+i));
}
