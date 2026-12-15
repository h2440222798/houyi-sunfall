import * as THREE from 'three';
import {put,texture} from './carving.js';

// The panorama is projected in view direction at infinity. Reflect it on the
// far hemisphere, and feather the two poles to avoid seams when looking up.
export function skyDome(root,heaven=false){
  const sky=texture(heaven?'heaven':'valley');
  const shader=new THREE.ShaderMaterial({
    uniforms:{sky:{value:sky},cool:{value:0},theme:{value:0},cold:{value:0},renewal:{value:0}},
    defines:heaven?{HEAVEN:1}:{},side:THREE.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      uniform sampler2D sky;
      uniform float cool,theme,cold,renewal;
      varying vec3 direction;
      void main(){
        vec3 d=normalize(direction);
        float above=asin(clamp(d.y,-1.,1.));
        float arc=atan(d.x,abs(d.z)+.00001);
        #ifdef HEAVEN
          float v=above*.76+.44;
          float u=.5+arc*.34;
          vec3 pole=vec3(.017,.09,.156);
        #else
          float v=above*.81+.068;
          float u=.51+arc*.34;
          vec3 pole=vec3(.012,.048,.068);
        #endif
        u=1.-abs(1.-abs(u));
        vec3 col=texture2D(sky,clamp(vec2(u,v),.002,.998)).rgb;
        col=mix(col,pole,smoothstep(.86,1.12,v));
        col=mix(col,vec3(.08,.17,.2),1.-smoothstep(-.16,.085,v));
        #ifdef HEAVEN
          col*=1.11+smoothstep(.6,1.,col.r)*.48;
        #else
          float l=dot(col,vec3(.28,.57,.15));
          vec3 fresh=mix(vec3(.04,.18,.31),vec3(1.3,1.26,1.05),l);
          col*=1.32+smoothstep(.45,.96,l)*.78;
          col=mix(col,fresh,max(cool*.8,renewal));
          if(theme>.5&&theme<1.5)col=mix(col,vec3(.015,.065,.095)+vec3(.52,.87,.82)*l,.88);
          if(theme>1.5)col=mix(col,fresh,.42);
          col=mix(col,vec3(.004,.014,.048)+vec3(.08,.14,.24)*l,cold*(1.-renewal));
        #endif
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const shell=put(root,new THREE.SphereGeometry(2,40,20),shader);
  shell.renderOrder=-100;shell.frustumCulled=shell.castShadow=shell.receiveShadow=false;
  return shader;
}

export function environment(id){
  const map=texture(id);
  if(!map)return null;
  map.mapping=THREE.EquirectangularReflectionMapping;
  return map;
}

const plane=`varying vec2 vUv;
  void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export function sunlight(parent,radius,index){
  const material=new THREE.ShaderMaterial({
    uniforms:{time:{value:0},seed:{value:index*9.1},broken:{value:0}},
    vertexShader:plane,fragmentShader:`
      varying vec2 vUv;
      uniform float time,seed,broken;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 p=(vUv-.5)*10.;
        float d=length(p),angle=atan(p.y,p.x);
        float t=time*.24+seed;
        float flare=noise(vec2(angle*6.+t,d*1.7-t*3.))*.63+noise(vec2(angle*23.,d*4.-t*4.))*.37;
        float delta=abs(d-1.);
        float glow=exp(-delta*6.5)*(.4+flare*1.7)+exp(-delta*1.15)*(.22+flare*.32);
        float jets=pow(flare,4.)*exp(-delta*1.95)*3.;
        float shine=exp(-abs(p.y)*19.-abs(p.x)*.8);
        vec3 bright=vec3(1.,.29,.028)*(glow+jets)+vec3(1.,.64,.15)*(exp(-delta*23.)*1.7+shine*.6);
        gl_FragColor=vec4(bright*(1.+broken*2.),1.-smoothstep(3.7,5.,d));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  const halo=put(parent,new THREE.PlaneGeometry(radius*10,radius*10),material);
  halo.castShadow=halo.receiveShadow=false;halo.renderOrder=1;
  return halo;
}

let gradient;
export function softSpot(){
  if(!gradient){
    const data=new Uint8Array(64*64*4);
    for(let i=0;i<4096;i++){
      const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
      data.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-r),3))],i*4);
    }
    gradient=new THREE.DataTexture(data,64,64);gradient.magFilter=THREE.LinearFilter;gradient.needsUpdate=true;
  }
  return gradient;
}

export function glow(parent,x,y,z,size,color,opacity=.55){
  const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:softSpot(),color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  flare.position.set(x,y,z);flare.scale.setScalar(size);parent.add(flare);return flare;
}

// Low banks of windblown dust. Expand in eye space so each puff keeps a soft
// silhouette when the player turns, even along the horizon.
export function dustVeil(root,rand){
  const count=115;
  const coords=[],phase=[],uv=[],indices=[];
  for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,d=34+rand()*156,offset=rand()*100;
    for(let j=0;j<4;j++){
      coords.push(Math.cos(a)*d,1.12+Math.abs(Math.sin(offset))*1.4,Math.sin(a)*d);
      uv.push(j%2,Math.floor(j/2));phase.push(offset);
    }
    const k=i*4;indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1));
  geo.setIndex(indices);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0},intensity:{value:1},tint:{value:new THREE.Color()}},
    vertexShader:`
      uniform float time;
      attribute float phase;
      varying vec2 st;
      varying float alpha,seed;
      void main(){
        st=uv;seed=phase;
        vec4 p=modelViewMatrix*vec4(position,1.);
        alpha=smoothstep(10.,51.,-p.z)*(1.-smoothstep(145.,216.,-p.z));
        p.x+=sin(time*.105+phase)*7.;
        p.xy+=(st-.5)*vec2(48.+19.*sin(phase),6.+3.*cos(phase));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float time,intensity;
      varying vec2 st;
      varying float alpha,seed;
      float hash(vec2 p){return fract(sin(dot(p,vec2(11.13,57.83)))*31346.1);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=vec2(st.x*6.-time*.11,st.y*2.)+seed;
        float density=.72*noise(p)+.28*noise(p*3.);
        float fade=1.-smoothstep(.09,.5,length(st-.5));
        gl_FragColor=vec4(tint,fade*density*.38*intensity*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const veil=put(root,geo,mat);
  veil.castShadow=veil.receiveShadow=false;
  return mat.uniforms;
}

// Contact occlusion for small forms below the texel size of the sun shadow map.
export function contacts(root,items,opacity=.73){
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const m=new THREE.MeshBasicMaterial({map:softSpot(),color:'#0d0804',transparent:true,depthWrite:false,opacity});
  const shadows=new THREE.InstancedMesh(plane,m,items.length);
  const dummy=new THREE.Object3D();
  items.forEach(([x,z,w,d=w,y=.369],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,1,d);dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix);
  });
  shadows.renderOrder=-1;root.add(shadows);
}

