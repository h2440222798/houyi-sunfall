import * as THREE from 'three';
import {resource} from './assets.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Textures belong to the whole game. Scenes may release their materials independently.
const cache=new Map();
const source={
  mud:'mud_cracked_dry_03', dirt:'stony_dirt_path', stone:'monastery_stone_floor',
  rock:'rock_face_03', timber:'rough_wood', thatch:'reed_roof_04', clay:'clay_plaster',
  hide:'brown_leather', bark:'chinese_cedar_bark', tile:'grey_roof_tiles_02',
  marble:'marble_rock_02', metal:'rusty_metal_02', linen:'rough_linen',
};

export function texture(id,normal=false,repeat=1){
  if(typeof document==='undefined')return null;
  const [u,v]=Array.isArray(repeat)?repeat:[repeat,repeat];
  const file=source[id]?'materials/'+source[id]+(normal?'-n':''):'art/'+id;
  const key=[file,u,v].join('/');
  if(!cache.has(key)){
    const t=new THREE.TextureLoader().load(resource(file+'.webp'));
    if(!normal)t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(u,v);t.anisotropy=4;
    cache.set(key,t);
  }
  return cache.get(key);
}

export function finish(color,kind=null,repeat=1,options={}){
  const {bump=.7,gain=1,...parameters}=options;
  const m=new THREE.MeshStandardMaterial({color,roughness:.79,...parameters});
  m.color.multiplyScalar(gain);
  if(kind){
    m.map=texture(kind,false,repeat);
    if(source[kind]){
      m.normalMap=texture(kind,true,repeat);
      m.normalScale.setScalar(bump);
    }else if(['crow','bronze','scales','feather'].includes(kind)){
      m.bumpMap=m.map;m.bumpScale=.006*bump;
    }
  }
  return m;
}

export const gilt=()=>finish('#ffe5ac','metal',1,{gain:1.8,metalness:.72,roughness:.31,bump:.28});
export const relief=(repeat=1)=>finish('#ffe7ba','bronze',repeat,{metalness:.54,roughness:.44,gain:1.15});
export const lit=(color,power=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power)});
export const tau=Math.PI*2;
export const seedRandom=(seed)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

export function group(parent,x=0,y=0,z=0){
  const obj=new THREE.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
}
export function put(parent,geometry,material,x=0,y=0,z=0){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=!material.isMeshBasicMaterial;
  parent.add(m);return m;
}
export const block=(parent,m,x,y,z,w,h,d)=>put(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z);
export const post=(parent,m,x,y,z,r,h,top=r,n=16)=>put(parent,new THREE.CylinderGeometry(top,r,h,n),m,x,y,z);
export const ring=(parent,m,x,y,z,r,tube,n=48)=>put(parent,new THREE.TorusGeometry(r,tube,6,n),m,x,y,z);
export function oval(parent,m,x,y,z,w,h,d,n=16){
  const o=put(parent,new THREE.SphereGeometry(1,n,Math.max(6,Math.floor(n*.65))),m,x,y,z);
  o.scale.set(w,h,d);return o;
}

// Grid with hand-shaped cross sections. u runs along a row, v from bottom to top.
export function surface(cols,rows,sample){
  const xyz=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,[x,y,z,s=u,t=v]=sample(u,v,i,j);
    xyz.push(x,y,z);uv.push(s,t);
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

// Row data [elevation, half-width, half-depth, z-offset, x-offset, pleat].
export function form(parent,m,rows,segments=24){
  return put(parent,surface(segments,rows.length-1,(u,v,i,j)=>{
    const [y,w,d=w,z=0,x=0,folds=0]=rows[j],a=(u-.5)*tau;
    const r=1+folds*(Math.sin(9*a+y)+.4*Math.cos(16*a-y));
    return [x+w*Math.sin(a)*r,y,z+d*Math.cos(a)*r];
  }),m);
}

// Tapered horns, branches, filigree, etc. Preserve the local frame around bends.
export function stroke(parent,m,points,radii,sides=8,steps=points.length*3){
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const frames=path.computeFrenetFrames(steps,false),centers=path.getSpacedPoints(steps);
  const pos=new THREE.Vector3();
  return put(parent,surface(sides,steps,(u,v,i,j)=>{
    let radius=radii;
    if(Array.isArray(radii)){
      const index=v*(radii.length-1),k=Math.min(Math.floor(index),radii.length-2);
      radius=THREE.MathUtils.lerp(radii[k],radii[k+1],index-k);
    }
    pos.copy(centers[j]).addScaledVector(frames.normals[j],Math.cos(tau*u)*radius)
      .addScaledVector(frames.binormals[j],Math.sin(tau*u)*radius);
    return pos.toArray();
  }),m);
}

// Collapse only rigid parts, leaving animated joints, targets and colliders separate.
export function weld(root){
  const sets=new Map();
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const shape=o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    if(!shape.index)shape.setIndex(Array.from({length:shape.attributes.position.count},(_,i)=>i));
    if(!sets.has(o.material))sets.set(o.material,[]);
    sets.get(o.material).push(shape);
  });
  root.clear();
  for(const [m,parts] of sets)put(root,parts.length===1?parts[0]:mergeGeometries(parts),m);
  return root;
}

export function stamp(parent,m,x,y,z,r){
  return put(parent,new THREE.CircleGeometry(r,64),m,x,y,z);
}

export function scatter(parent,geometry,material,transforms,casts=true){
  const instances=new THREE.InstancedMesh(geometry,material,transforms.length);
  const pivot=new THREE.Object3D();
  transforms.forEach(([x,y,z,w,h=w,d=w,yaw=0,pitch=0,roll=0,tint],i)=>{
    pivot.position.set(x,y,z);pivot.scale.set(w,h,d);pivot.rotation.set(pitch,yaw,roll);
    pivot.updateMatrix();instances.setMatrixAt(i,pivot.matrix);
    if(tint)instances.setColorAt(i,new THREE.Color(tint));
  });
  instances.castShadow=casts;instances.receiveShadow=true;parent.add(instances);return instances;
}
