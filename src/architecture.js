import * as THREE from 'three';
import {texture,finish,relief,gilt,lit,group,put,block,post,ring,oval,form,surface,stroke,stamp,weld,tau} from './carving.js';
import {glow} from './atmosphere.js';

export function craft(celestial=false){
  const bronze=relief(),gold=gilt();
  const stone=finish(celestial?'#577281':'#847971','marble',[2,1],{roughness:.56});
  const wood=finish(celestial?'#e47b59':'#c59777','timber',1,{gain:1.45});
  const slate=finish(celestial?'#477687':'#625953','tile',1,{side:THREE.DoubleSide,roughness:.57});
  const mask=finish('#fff6dc','crow',1,{roughness:.38,metalness:.48});
  const dark=finish('#725644','timber');
  const light=lit('#ffac4f',3.6);
  const cloth=finish('#dc2820','linen',1,{side:THREE.DoubleSide,gain:1.65});
  const silk=finish('#d21e0f','linen',[2,6],{side:THREE.DoubleSide,gain:1.62,bump:.33});
  // The crest and hem are sampled in the cloth's own UVs so they deform
  // with every fold and do not intersect the waving fabric.
  const motif=texture('crow');
  silk.onBeforeCompile=shader=>{
    shader.uniforms.crest={value:motif};
    shader.fragmentShader='uniform sampler2D crest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 clothUv=vMapUv/vec2(2.,6.);
      vec2 disc=(clothUv-vec2(.5,.715))*vec2(1.37,4.6);
      vec3 engraving=texture2D(crest,disc+.5).rgb;
      float edge=abs(clothUv.x-.5);
      float trim=smoothstep(.437,.444,edge)-smoothstep(.45,.46,edge);
      float inlay=1.-smoothstep(.47,.49,length(disc));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.49,.102),trim*.85);
      diffuseColor.rgb=mix(diffuseColor.rgb,engraving*vec3(1.55,1.08,.61),inlay*.86);
    `);
  };
  const thatch=finish('#ddbc84','thatch',1,{side:THREE.DoubleSide});
  const plaster=finish('#ffefd3','clay',1,{gain:2.15});
  return {bronze,gold,stone,wood,slate,mask,dark,light,cloth,silk,thatch,plaster};
}

// Four sweeping roof skirts share the same ridge endpoints. Sculpt the hips,
// rolled eaves and the small upturned finials independently of the tile surface.
export function roof(root,p,y,width,depth,height,straw=false){
  const w=width/2,d=depth/2,r=w*(straw?.8:.55),lift=straw?.14:.5;
  const edge=straw?p.wood:p.gold;
  function point(x,side,t){
    const spread=r+(w-r)*t;
    return [x*spread,y+height*(Math.pow(1-t,1.62)+lift*Math.pow(x,6)*t*t),side*d*t];
  }
  for(const side of [-1,1]){
    put(root,surface(24,8,(u,t)=>[...point(u*2-1,side,t),u*width/2.4,1-t]),straw?p.thatch:p.slate);
    put(root,surface(16,8,(u,t)=>{
      const [x,h,z]=point(side,2*u-1,t);
      return [x,h-lift*height*t*t*(1-Math.pow(2*u-1,4)),z,u*depth/2.4,1-t];
    }),straw?p.thatch:p.slate);
    for(const end of [-1,1]){
      const hip=Array.from({length:7},(_,i)=>point(end,side,i/6));
      if(!straw)hip.push([end*(w+.34),y+height*lift+.56,side*(d+.34)]);
      stroke(root,edge,hip,straw?.1:[.092,.11,.1,.14,.008],8,14);
    }
    const rim=Array.from({length:17},(_,i)=>point(i/8-1,side,1));
    stroke(root,p.dark,rim,straw?.14:.13,8,24).position.y=-.09;
    stroke(root,edge,rim,.045,6,24).position.y=.02;
    const ends=Array.from({length:13},(_,i)=>[side*w,y+height*lift*(i/6-1)**4,(i/6-1)*d]);
    stroke(root,p.dark,ends,.13,6,18).position.y=-.09;
    stroke(root,edge,ends,.045,6,18);
    if(!straw){
      for(let i=-6;i<=6;i++){
        const x=i*w*.115;
        block(root,p.wood,x,y-.29,.64*d*side,.17,.23,1.02).rotation.x=side*.22;
        block(root,p.gold,x,y-.38,side*(.64*d+.5),.18,.14,.07);
      }
      for(let i=0;i<3;i++)stroke(root,edge,[[side*(r-.35),y+height,0],[side*(r+.1),y+height+.18,0],[side*(r+.32+i*.1),y+height+.68-i*.21,0]],[.11,.082,.008],7,6);
    }
  }
  block(root,p.dark,0,y-.15,0,width*.83,.24,depth*.8);
  block(root,edge,0,y-.29,0,width*.8,.09,depth*.78);
  stroke(root,edge,[[-r-.28,y+height+.09,0],[0,y+height,0],[r+.28,y+height+.09,0]],.13,10,8);
}

export function pillar(parent,p,x,y,z,h,r,ornate=true){
  const column=group(parent,x,y,z);
  post(column,p.wood,0,h/2,0,r,h,r*.89,24);
  for(const top of [false,true]){
    const base=top?h:0,s=top?-1:1;
    post(column,p.stone,0,base+s*.17,0,r*1.5,.34,r*1.5,12);
    post(column,p.bronze,0,base+s*.69,0,r*1.12,.83,r*1.14,24);
    for(const dy of [.31,1.11,1.23])post(column,p.gold,0,base+s*dy,0,r*1.2,.067,r*1.2,24);
    if(ornate){
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        const stud=oval(column,p.gold,Math.sin(a)*r*1.18,base+s*.37,Math.cos(a)*r*1.18,.065,.07,.07,8);
        stud.rotation.y=a;
      }
    }
  }
  if(ornate){
    post(column,p.bronze,0,h*.54,0,r*1.012,h*.41,r*.99,32);
    for(const t of [.33,.75])post(column,p.gold,0,h*t,0,r*1.08,.07,r*1.08,24);
    for(let j=0;j<4;j++){
      const a=tau*j/4;
      const rib=block(column,p.gold,Math.sin(a)*r,h*.5,Math.cos(a)*r,.042,h-.86,.058);
      rib.rotation.y=a;
    }
  }
  return column;
}

export function lantern(parent,p,x,y,z,s=1){
  const o=group(parent,x,y,z);o.scale.setScalar(s);
  post(o,p.stone,0,.11,0,.36,.22,.29,8);
  post(o,p.bronze,0,.45,0,.17,.58,.13,8);
  post(o,p.gold,0,.78,0,.28,.16,.4,8);
  post(o,p.light,0,1.12,0,.27,.57,.26,8);
  for(let i=0;i<6;i++)post(o,p.dark,.27*Math.sin(i*tau/6),1.13,.27*Math.cos(i*tau/6),.025,.62,.025,5);
  post(o,p.dark,0,1.5,0,.46,.22,.18,8);
  post(o,p.gold,0,1.42,0,.464,.058,.43,8);
  post(o,p.gold,0,1.72,0,.13,.29,.01,8);
  return o;
}

export function streamer(parent,p,x,y,z,w,h,phase,flags){
  const geometry=surface(8,26,(u,v)=>{
    const fray=(Math.sin(u*111+phase)*.06+.025+Math.abs(u-.5)*.34)*(1-v)**6;
    return [(u-.5)*w,(v-1+fray)*h,.05*Math.sin(15*u)];
  });
  const flag=put(parent,geometry,p.silk,x,y,z);
  flag.userData={base:Float32Array.from(geometry.attributes.position.array),phase,h};
  flags.push(flag);
  return flag;
}
export function flutter(flags,time){
  for(const {geometry,userData:{base,phase,h}} of flags){
    const a=geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=base[i*3],y=base[i*3+1],t=-y/h;
      const wave=Math.sin(5*x+time*2.5+y*2+phase);
      a.setXYZ(i,x+t*t*(.48+.18*Math.cos(time*2+phase+y)),y+.075*t*wave,base[i*3+2]+(.23*wave+.16*Math.sin(10*x+time*3+y))*t);
    }
    a.needsUpdate=true;geometry.computeVertexNormals();
  }
}

export function hall(parent,p,x,y,z,scale=1,gate=false){
  const root=group(parent,x,y,z);root.scale.setScalar(scale);
  for(const side of [-1,1]){
    for(const depth of [-1.3,1.3])pillar(root,p,side*4,0,depth,6.8,.42,false);
    block(root,p.bronze,side*4,6.17,0,1.55,.75,4);
    for(let k=0;k<3;k++)block(root,p.wood,side*4,5.58+.22*k,0,1.28+k*.53,.21,3.7+k*.52);
    block(root,p.wood,side*3.1,5.15,1.24,.32,2.45,.35).rotation.z=-side*.81;
  }
  if(!gate){
    block(root,p.plaster,0,2.67,0,8,5.33,2.55);
    for(let i=-2;i<=2;i++){
      block(root,p.dark,i*1.55,2.4,1.34,1.3,4.8,.15);
      for(let j=0;j<5;j++)block(root,p.wood,i*1.55+(j-2)*.25,3.5,1.45,.067,2.5,.08);
      for(let j=0;j<3;j++)block(root,p.wood,i*1.55,2.2+j,1.46,1.3,.1,.06);
    }
  }
  for(const f of [-1,1]){
    block(root,p.wood,0,5.94,f*1.32,11,.86,.52);
    block(root,p.gold,0,5.53,f*1.32,11.25,.089,.6);
    block(root,p.bronze,0,6.03,f*1.61,3,1.37,.15);
    stamp(root,p.mask,0,6,f*1.71,.78).rotation.y=f<0?Math.PI:0;
  }
  roof(root,p,6.9,13.6,6.7,2.2);
  block(root,p.wood,0,8.3,0,7.7,1.78,2.8);
  for(let i=-4;i<=4;i++)block(root,p.gold,i*.88,8.4,1.43,.09,1.38,.09);
  roof(root,p,9.25,11,5.2,2.3);
  return weld(root);
}

export function shrineLights(root,x,y,z,intensity=1){
  glow(root,x,y,z,3.8*intensity,'#ffa440',.82);
  glow(root,x,y,z,1.6*intensity,'#ffd892',.75);
}
