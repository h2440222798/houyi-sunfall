import * as THREE from 'three';
import {contacts,dustVeil} from './atmosphere.js';
import {group,finish,oval,weld,stroke,tau,scatter,surface,seedRandom} from './carving.js';

// Irregular strata: adjacent rings share vertical fractures, with smaller offsets
// at each height so rocks have both silhouette detail and broken strata.
export function crag(seed=0){
  const cols=23,rows=12;
  return surface(cols,rows,(u,v)=>{
    const a=u*tau,t=seed+v*1.5;
    const flank=.87+.19*Math.sin(3*a+t)+.165*Math.sin(7*a+seed)+.075*Math.sin(11*a-t);
    const r=(1-v**14)*flank*(1-.28*v-.31*Math.sin(1.48*v)+.059*Math.cos(v*26+a));
    const y=v+(.031*Math.cos(4*a+t*3.7)+.097*Math.sin(3*a+seed)*v)*(1-v**8);
    return [Math.sin(a)*r+Math.sin(seed)*v*.19,y,Math.cos(a)*r,u*4,v*3];
  });
}

function deadwood(random){
  const root=new THREE.Group(),wood=finish('#eeeeee','bark');
  const ends=[];
  function branch(start,length,a,heading,radius,order){
    const end=start.clone().add(new THREE.Vector3(Math.cos(heading)*Math.sin(a),Math.cos(a),Math.sin(heading)*Math.sin(a)).multiplyScalar(length));
    const bend=start.clone().lerp(end,.48);
    bend.x+=length*(random()-.5)*.24;bend.y+=length*(random()-.5)*.18;bend.z+=length*(random()-.5)*.24;
    const twig=stroke(root,wood,[start.toArray(),bend.toArray(),end.toArray()],[radius,radius*.7,radius*(order?.45:.035)],order>1?7:4,order>1?5:3);
    if(order>0){
      const knot=radius*.58;
      oval(root,wood,end.x,end.y,end.z,knot,knot,knot,8);
      const n=order>1?7:4;
      const p=twig.geometry.attributes.position,midpoint=new THREE.Vector3();
      for(let k=0;k<n;k++)midpoint.add(new THREE.Vector3().fromBufferAttribute(p,(order>1?3:2)*(n+1)+k));
      midpoint.divideScalar(n);
      for(let i=0;i<(order===3?3:2);i++){
        const rad=heading+i*2.4+.3+random();
        branch(i===0?end:midpoint.clone().lerp(end,.12+random()*.42),length*(.52+random()*.25),.25+random()*1.21,rad,radius*(i===0?.54:.38),order-1);
      }
    }else ends.push(end);
  }
  branch(new THREE.Vector3(0,-.11,0),3.48,.14,random()*tau,.31,3);
  // Fine twigs at every tip stop the scorched trees ending in blunt forks.
  for(const tip of ends){
    const dir=tip.clone().setY(.45).normalize();
    for(const s of [-1,1]){
      const end=tip.clone().addScaledVector(dir,.51);
      end.y+=s*.33+.31;end.x+=.28*s;
      stroke(root,wood,[tip.toArray(),tip.clone().addScaledVector(dir,.26).toArray(),end.toArray()],[.019,.011,.001],4,4);
    }
  }
  for(let k=0;k<6;k++){
    const a=tau*k/6;
    stroke(root,wood,[[0,.8,0],[Math.cos(a)*.26,.17,Math.sin(a)*.26],[Math.cos(a)*.83,-.06,Math.sin(a)*.83]],[.115,.15,.01],6,4);
  }
  weld(root);
  return {geometry:root.children[0].geometry,ends};
}

// Narrow leaves grow in pairs along the same petiole. Vary the tilt of each
// branch so neighbouring sprays retain distinct silhouettes in backlight.
function canopy(random){
  const points=[],indices=[],tints=[];
  function point(x,y,z,luma){
    points.push(x,y,z);
    tints.push(luma,.85*luma+.12,luma*.65);
    return points.length/3-1;
  }
  for(let j=0;j<8;j++){
    const heading=tau*j/8+random()*.52,dx=Math.cos(heading),dz=Math.sin(heading);
    const reach=.55+random()*.62,lift=random()*1.23-.33;
    let previous;
    for(let n=0;n<6;n++){
      const t=n/5,run=reach*t,x=dx*run,z=dz*run,y=t*(lift+.61*(1-t));
      const width=.013-.011*t;
      const stem=point(x-dz*width,y,z+dx*width,.23);
      point(x+dz*width,y,z-dx*width,.23);
      if(n===0){previous=stem;continue;}
      indices.push(previous,previous+1,stem,stem,previous+1,stem+1);previous=stem;
      for(const s of [-1,1]){
        const a=heading+s*(.51+random()*.93),u=Math.cos(a),v=Math.sin(a);
        const length=.17+random()*.205,side=length*.249,angle=lift*.41+random()*.85-.64;
        const brightness=.36+t*.56+random()*.35;
        const ax=x+u*length*.42,az=z+v*length*.42,ay=y+angle*length*.53+.024;
        const k=point(x,y,z,brightness*.54);
        point(ax-v*side,ay,az+u*side,brightness*.87);
        point(ax,ay+.024,az,brightness);
        point(ax+v*side,ay,az-u*side,brightness*.82);
        point(x+u*length,y+angle*length,z+v*length,brightness*1.1);
        indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

// Deform the shared template in local space. The instance transforms must
// stay at the branch tips and soil surface throughout the renewal shot.
function sprout(geometry){
  geometry.computeBoundingSphere();
  const attr=geometry.attributes.position,full=attr.array.slice();
  let last=1;
  return progress=>{
    if(last===progress)return;
    last=progress;
    for(let i=0;i<full.length;i++)attr.array[i]=full[i]*progress;
    attr.needsUpdate=true;
  };
}

function clump(random){
  const points=[],indices=[],tints=[];
  for(let i=0;i<12;i++){
    const angle=random()*tau,r=random()*.29;
    const sx=Math.cos(angle),sz=Math.sin(angle);
    const x=r*sx,z=r*sz,y=0;
    const h=.24+random()*.59,w=.011;
    const k=points.length/3;
    for(let j=0;j<3;j++){
      const t=j*.5,bend=t*t*.27,width=w*(j===2?.04:1);
      const b=.23+.64*t+random()*.17;
      for(const s of [-1,1]){
        points.push(x+sx*bend+sz*s*width,y+h*t,z+sz*bend-sx*s*width);
        tints.push(b,b,b*(.77+t*.35));
      }
      const l=k+j*2;
      if(j>0)indices.push(l-2,l-1,l,l-1,l+1,l);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

export function wilds(root,random,regions){
  const trees=[],foliage=[],patches=[],ao=[];
  // Keep whole patches on the GPU. Cull the small ground details as a group
  // when they occupy less than a few pixels beyond the surrounding haze.
  function patchesOf(parent,geo,mat,items){
    const buckets=new Map();
    for(const item of items){
      const id=Math.floor(item[0]/54)+16*Math.floor(item[2]/54);
      if(!buckets.has(id))buckets.set(id,[]);
      buckets.get(id).push(item);
    }
    for(const bucket of buckets.values()){
      const tile=scatter(parent,geo,mat,bucket,false);
      tile.computeBoundingSphere();patches.push(tile);
    }
  }
  const bark=finish('#9f9080','bark',1,{bump:1.35});
  const leafMat=finish('#96b749',null,1,{side:THREE.DoubleSide,vertexColors:true,emissive:'#192304',emissiveIntensity:.58});
  const rockMat=finish('#999fa4','rock',1,{gain:1.26});
  const straw=finish('#d3aa56',null,1,{vertexColors:true,side:THREE.DoubleSide});
  const grass=clump(random),leaf=canopy(seedRandom(477)),newGrass=grass.clone();
  const sproutLeaves=sprout(leaf),sproutGrass=sprout(newGrass);
  const grow=amount=>{sproutLeaves(amount);sproutGrass(amount);};
  const peaks=[[],[],[]],stones=[],weeds=[],buds=[];
  const routes=Object.values(regions);
  function pathDistance(x,z){
    let d=Math.hypot(x,z)-15;
    for(const p of routes){
      const l=Math.min(1,Math.max(0,(x*p.x+z*p.z)/(p.x*p.x+p.z*p.z)));
      d=Math.min(d,Math.hypot(x-l*p.x,z-l*p.z),Math.hypot(x-p.x,z-p.z)-22);
    }
    return d;
  }
  // Two layers of tooth-like escarpments beyond the playable boundary.
  for(let i=0;i<176;i++){
    const a=i*2.399963,d=212+random()*116,lift=.52+.46*Math.sin(7*a+.34)**2;
    const w=13+random()*20,h=(17+random()*54)*lift;
    peaks[i%3].push([Math.sin(a)*d,-h*.22,Math.cos(a)*d,w,h,w*.75,a]);
  }
  for(let i=0;i<88;i++){
    const a=random()*tau,d=68+random()*117,x=d*Math.sin(a),z=d*Math.cos(a);
    if(pathDistance(x,z)<19)continue;
    peaks[i%3].push([x,-2,z,3+random()*8,3+random()*13,6,a]);
  }
  for(let i=0;i<3;i++){
    scatter(root,crag(i*2.3),rockMat,peaks[i],false);
    const template=deadwood(random),branches=[];
    for(let j=0;j<34;j++){
      const a=random()*tau,r=j<9?26+random()*12:42+random()*138;
      const x=Math.sin(a)*r,z=Math.cos(a)*r;
      if(pathDistance(x,z)<7)continue;
      const size=.72+random()*.9;
      branches.push([x,.3,z,size,size,size,a]);
    }
    if(i===0)branches.push([-9.8,.31,-3.6,1.53,1.58,1.53,-.4],[11.84,.32,2.4,1.36,1.43,1.36,2.7]);
    for(const [x,,z,size] of branches)ao.push([x,z,4.5*size,4.5*size,Math.hypot(x,z)<21?.369:.31]);
    const forest=scatter(root,template.geometry,bark,branches);
    trees.push(forest);
    const crowns=group(root),sprays=[];
    for(const [x,y,z,w,h,d,a] of branches){
      for(const tip of template.ends){
        const v=tip.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a);
        sprays.push([x+v.x*w,y+v.y*h,z+v.z*d,w,h,d,a]);
      }
    }
    scatter(crowns,leaf,leafMat,sprays,false);crowns.visible=false;foliage.push(crowns);
  }
  for(let i=0;i<2900;i++){
    const a=random()*tau,d=9+random()**1.36*175,x=Math.sin(a)*d,z=Math.cos(a)*d;
    const clearance=pathDistance(x,z);
    const village=d<21&&d>10&&Math.abs(z)>3&&Math.abs(x)>3.8;
    if(!village&&clearance<3.7)continue;
    if(i%3===0){
      const size=village?.06+random()*.24:.12+random()*.74;
      stones.push([x,.23,z,size,size*(.45+random()),size*.8,random()*tau]);
    }
    const g=.22+random()*(village?.47:1.17);
    weeds.push([x,.31,z,g,g,g,a]);buds.push([x,.31,z,g*1.44,g*1.48,g*1.44,-a]);
  }
  for(const region of routes){
    const a=Math.atan2(region.x,region.z),d=Math.hypot(region.x,region.z);
    for(let i=0;i<400;i++){
      const l=24+random()*(d-48),side=i%2?1:-1,w=side*(3.38+random()*2.5);
      const x=l*Math.sin(a)+w*Math.cos(a),z=l*Math.cos(a)-w*Math.sin(a);
      const size=.17+random()*.85;
      weeds.push([x,.31,z,size,size,size,random()*tau]);
    }
  }
  for(let i=0;i<125;i++){
    const a=random()*tau,d=3.85+10*random(),x=Math.sin(a)*d,z=Math.cos(a)*d;
    buds.push([x,.36,z,.6,.6,.6,a]);
  }
  patchesOf(root,grass,straw,weeds);
  const shoots=group(root);patchesOf(shoots,newGrass,leafMat,buds);shoots.visible=false;
  // A low-cost chipped boulder profile for the thousands of small stones.
  const pebble=surface(8,4,(u,v)=>{
    const r=1-.6*v-.36*v**8+.086*Math.sin(tau*3*u+v);
    return [Math.sin(tau*u)*r,v,Math.cos(tau*u)*r];
  });
  patchesOf(root,pebble,rockMat,stones);
  for(const [x,,z,w] of stones)ao.push([x,z,w*4.8,w*4.8,Math.hypot(x,z)<21?.369:.313]);
  for(const layer of peaks)for(const [x,,z,w,,d] of layer)if(Math.hypot(x,z)<200)ao.push([x,z,w*4.65,d*4.65,.311]);
  contacts(root,ao,.88);
  const dust=dustVeil(root,random);
  return {trees,foliage,shoots,leafMat,patches,dust,grow};
}
