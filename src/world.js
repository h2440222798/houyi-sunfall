import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildHeavenScene,updateHeaven,disposeHeaven} from './heaven.js';
import {buildBossView,updateBossView} from './boss-view.js';
import {BASE_FOV} from './story.js';
import {buildOverworld,updateOverworld,constrainOverworldPosition} from './overworld.js';
import {buildJinwuView,updateJinwuView,disposeJinwuView} from './jinwu-view.js';
import {SUN_POSITIONS} from './global-suns.js';

import {makeBow,makeArrow} from './divine-bow.js';
import {skyDome,environment,sunlight,softSpot} from './atmosphere.js';
import {texture} from './carving.js';
import {flexPlumage} from './sunbird.js';

const rng=(seed)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};



export class World {
  constructor(canvas) {
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    this.renderer.setSize(innerWidth,innerHeight);
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.03;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.scene=new THREE.Scene();
    this.scene.fog=new THREE.FogExp2('#9d6643',.0046);
    this.camera=new THREE.PerspectiveCamera(BASE_FOV,innerWidth/innerHeight,.05,1000);
    this.camera.rotation.order='YXZ';
    this.camera.position.set(0,2.3,21);
    this.camera.lookAt(0,24,-130);
    this.scene.add(this.camera);
    this.hemi=new THREE.HemisphereLight('#f5b978','#30292c',1.65);this.scene.add(this.hemi);
    this.sunLight=new THREE.DirectionalLight('#ffbf75',3.3);
    this.sunLight.position.set(-45,75,-45);this.sunLight.castShadow=true;
    Object.assign(this.sunLight.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:200});
    this.sunLight.shadow.mapSize.set(2048,2048);this.sunLight.shadow.bias=-.00021;this.sunLight.shadow.normalBias=.034;this.scene.add(this.sunLight);this.scene.add(this.sunLight.target);
    this.rim=new THREE.DirectionalLight('#e59b49',1.2);this.rim.position.set(20,10,20);this.scene.add(this.rim);
    this.cool=0;this.effectEnabled=true;this.location='earth';this.heaven=null;this.theme='earth';this.bossViews=new Map();this.jinwuViews=new Map();this.finalReady=null;this.finalStarted=false;this.finalBowStart=null;
    this.earthFog=this.scene.fog;
    this.skyLight={earth:environment('valley'),heaven:environment('heaven')};
    this.scene.environment=this.skyLight.earth;this.scene.environmentIntensity=.58;
    this.buildEarthScene();this.buildBow();
    this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.32,.61,1.04);this.composer.addPass(this.bloom);
    this.heat=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},heat:{value:1}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform float time;uniform float heat;varying vec2 vUv;void main(){vec2 uv=vUv;float edge=smoothstep(.15,.65,abs(uv.x-.5));uv.x+=sin(uv.y*83.+time*1.8)*sin(uv.y*31.-time)*.0007*heat*edge;gl_FragColor=texture2D(tDiffuse,uv);}`});this.composer.addPass(this.heat);this.composer.addPass(new OutputPass());
    // This postprocess input has only mip 0. Explicit LOD keeps derivatives
    // well-defined inside the variable-length edge search on Windows GPUs.
    // Use a single sample return for the varying-UV branch on ANGLE/D3D.
    const fxaa=FXAAShader.fragmentShader
      .replace('texture( tex2D, uv )','textureLod( tex2D, uv, 0. )')
      .replace(/if \( ShouldSkipPixel\( luminance \) \) \{\s*return Sample\( tex2D, uv \);\s*\}([\s\S]*?)return Sample\( tex2D, uv \);/,
        'if ( !ShouldSkipPixel( luminance ) ) {$1}\nreturn Sample( tex2D, uv );');
    this.aa=new ShaderPass({...FXAAShader,fragmentShader:fxaa});
    this.composer.addPass(this.aa);
    this.updateSampling();
    this.flashLight=new THREE.PointLight('#ffd67d',0,18);this.scene.add(this.flashLight);
    this.impactParticles=[];this.fallingSuns=[];
    this.renderer.setAnimationLoop(null);
  }
  buildEarthScene(){
    if(this.earthRoot)return;
    const existing=new Set(this.scene.children);
    this.buildSky();
    this.overworld=buildOverworld();this.scene.add(this.overworld.root);this.groundMaterial=this.overworld.groundMaterial;this.floorTop=this.overworld.plaza;this.shoots=this.overworld.shoots;this.flags=[];this.targets=[];this.targetGroup=new THREE.Group();this.scene.add(this.targetGroup);
    this.buildSuns();this.buildParticles();this.buildDanger();
    this.earthRoot=new THREE.Group();this.earthRoot.name='earth';
    for(const child of [...this.scene.children])if(!existing.has(child))this.earthRoot.add(child);
    this.scene.add(this.earthRoot);
  }
  enterHeaven(){
    this.enterEarth();
    this.location='heaven';this.earthRoot.visible=false;
    this.heaven=buildHeavenScene();this.scene.add(this.heaven.root);
    this.scene.environment=this.skyLight?.heaven||null;this.scene.environmentIntensity=.79;
    this.scene.fog=new THREE.FogExp2('#e8d5b3',.012);
    this.sunLight.position.set(-56,56,-33);this.sunLight.target.position.set(0,0,0);
    this.hemi.color.set('#d1eeff');this.hemi.groundColor.set('#324758');this.hemi.intensity=1.01;
    this.sunLight.color.set('#ffdfac');this.sunLight.intensity=4.35;this.rim.color.set('#a2ccdb');this.rim.intensity=.5;
    this.bow.visible=false;this.equipStart=null;
    this.heat.uniforms.heat.value=0;if(this.bloom)this.bloom.strength=.24;
  }
  enterEarth(){
    // Detach the shared bow before disposing heaven-owned geometry/materials.
    if(this.bow){this.finalBowStart=null;this.camera.add(this.bow);this.bow.scale.setScalar(this.heldBowScale());this.bow.rotation.set(0,0,-.18);this.bow.position.copy(this.heldBowOffset());this.setBowGlow(0);for(const m of this.bowHands)m.visible=true;}
    if(this.heaven){disposeHeaven(this.heaven);this.heaven=null;}
    this.location='earth';this.scene.environment=this.skyLight?.earth||null;this.scene.environmentIntensity=.58;this.earthRoot.visible=true;this.scene.background=null;this.scene.fog=this.earthFog;
    this.hemi.intensity=1.65;this.hemi.groundColor.set('#30292c');this.rim.color.set('#e59b49');this.rim.intensity=1.2;
    if(this.bloom)this.bloom.strength=.32;
  }
  setBowGlow(strength){
    this.bow.traverse(o=>{if(o.isMesh&&o.material.emissive){o.material.emissive.set('#ffbd58');o.material.emissiveIntensity=strength*.18;}});
  }
  heldBowOffset(){return new THREE.Vector3(.46*Math.min(1,this.camera.aspect/1.6),-.335,-.95);}
  heldBowScale(){return Math.max(.72,Math.min(1,this.camera.aspect/1.25));}
  offerBow(){
    this.heaven.offerAnchor.add(this.bow);this.bow.position.set(0,0,0);this.bow.rotation.set(0,.15,-.1);this.bow.scale.setScalar(2.6);this.bow.visible=true;
    for(const m of this.bowHands)m.visible=false;this.heldArrow.visible=false;this.setBowGlow(.65);
  }
  beginEquip(){
    this.scene.updateMatrixWorld(true);this.scene.attach(this.bow);
    this.equipStart={position:this.bow.position.clone(),quaternion:this.bow.quaternion.clone(),scale:this.bow.scale.x};
  }
  updateCelestial(dt,time,{beat='approach',claim=0,equipProgress=0,hasBow=false}={}){
    if(!this.heaven)return;
    const offering=['offering','claim','equipping'].includes(beat);
    updateHeaven(this.heaven,dt,time,{offering,claim,departing:beat==='departure'||beat==='falling',edgeApproach:hasBow?THREE.MathUtils.smoothstep(-this.camera.position.z,1,4.6):0});
    if(beat==='offering'||beat==='claim'){
      this.bow.rotation.y=Math.sin(time*.5)*.40;this.bow.position.y=Math.sin(time*1.4)*.09;this.setBowGlow(.68+Math.sin(time*2)*.22+claim*1.6);
    }else if(beat==='equipping'&&this.equipStart){
      const p=THREE.MathUtils.smoothstep(equipProgress,0,1),target=this.camera.localToWorld(this.heldBowOffset());
      const q=this.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,-.18)));
      this.bow.position.lerpVectors(this.equipStart.position,target,p);this.bow.quaternion.slerpQuaternions(this.equipStart.quaternion,q,p);this.bow.scale.setScalar(THREE.MathUtils.lerp(this.equipStart.scale,this.heldBowScale(),p));this.setBowGlow((1-p)*2.4);
    }else if(hasBow){
      if(this.bow.parent!==this.camera){this.camera.add(this.bow);this.bow.rotation.set(0,0,-.18);this.setBowGlow(0);for(const m of this.bowHands)m.visible=true;}
      this.bow.scale.setScalar(this.heldBowScale());this.bow.position.copy(this.heldBowOffset());this.bow.visible=true;this.heldArrow.visible=true;
    }else this.bow.visible=false;
    this.heat.uniforms.heat.value=0;
  }
  buildSky(){this.skyMaterial=skyDome(this.scene);}
  buildSuns(){
    this.suns=[];
    for(let i=0;i<10;i++){
      const group=new THREE.Group();
      group.position.copy(SUN_POSITIONS[i]);this.scene.add(group);
      const radius=3.8+(i%3)*.28;
      const coreMat=new THREE.MeshBasicMaterial({map:texture('marble'),color:new THREE.Color(4.3,2.1,.43),fog:false});
      const core=mesh(new THREE.SphereGeometry(radius,40,24),coreMat,group);
      const halo=sunlight(group,radius,i);
      this.suns.push({group,core,halo,radius,base:group.position.clone(),index:i,fall:0});
    }
  }
  buildBow(){
    Object.assign(this,makeBow(this.camera));
    this.bow.position.copy(this.heldBowOffset());this.bow.rotation.z=-.18;
    this.heldArrow=this.createArrow();this.bow.add(this.heldArrow);
    this.heldArrow.position.set(-.042,0,.10);this.heldArrow.rotation.set(.14,.24,0);
  }
  createArrow(){return makeArrow();}
  setArrowType(arrow,type,held=false){const rope=type==='rope';arrow.userData.tip.material.color.set(rope?'#a0ffe0':'#f4d18a');arrow.userData.coil.visible=rope;arrow.userData.trail.visible=rope&&!held;}
  buildParticles(){
    const r=rng(84),n=170,positions=new Float32Array(n*3),vel=new Float32Array(n);
    for(let i=0;i<n;i++){positions[i*3]=(r()-.5)*85;positions[i*3+1]=r()*26;positions[i*3+2]=(r()-.5)*85;vel[i]=.3+r();}
    this.ash=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3)),new THREE.PointsMaterial({color:'#edc18b',map:softSpot(),size:.14,transparent:true,opacity:.55,depthWrite:false}));this.ash.userData.vel=vel;this.scene.add(this.ash);
  }
  buildDanger(){
    this.dangerGroup=new THREE.Group();this.scene.add(this.dangerGroup);this.dangerGroup.visible=false;
    this.dangerRing=mesh(new THREE.RingGeometry(3.05,3.2,64),new THREE.MeshBasicMaterial({color:'#ff7540',transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}),this.dangerGroup,0,.42,0);this.dangerRing.rotation.x=-Math.PI/2;
    const fill=mesh(new THREE.CircleGeometry(3.1,64),new THREE.MeshBasicMaterial({color:'#ff5b2f',transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}),this.dangerGroup,0,.41,0);fill.rotation.x=-Math.PI/2;
    this.beam=mesh(new THREE.CylinderGeometry(.3,3,70,20,1,true),new THREE.MeshBasicMaterial({color:'#ffc45c',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),this.dangerGroup,0,35,0);
  }
  enterBoss(boss,origin={x:0,z:0}){
    for(const view of this.bossViews.values())view.root.visible=false;
    if(!this.bossViews.has(boss.id)){const view=buildBossView(boss.id);this.bossViews.set(boss.id,view);this.earthRoot.add(view.root);}
    this.bossView=this.bossViews.get(boss.id);this.theme=boss.meta.theme;
    this.bossView.root.position.set(origin.x||0,0,origin.z||0);this.bossView.root.visible=true;this.bossView.dustTime=0;this.targetGroup.visible=false;
    this.updateBoss(boss,0,0,{x:this.camera.position.x-origin.x,y:this.camera.position.y,z:this.camera.position.z-origin.z});
  }
  enterRegion(boss,origin){this.enterBoss(boss,origin);}
  leaveRegion(){if(this.bossView)this.bossView.root.visible=false;this.bossView=null;this.theme='earth';}
  constrainPosition(position){return constrainOverworldPosition(position,this.overworld.collisions);}
  updateBoss(boss,dt,time,localPlayer){
    if(!this.bossView?.root.visible)return;
    const origin=this.bossView.root.position,player=localPlayer||{x:this.camera.position.x-origin.x,y:this.camera.position.y,z:this.camera.position.z-origin.z};
    this.bossView.root.updateMatrixWorld(true);updateBossView(this.bossView,boss,time,player);
    if(boss.phase==='charge'){
      this.bossView.dustTime+=dt;
      if(this.bossView.dustTime>.14){this.bossView.dustTime=0;this.dustBurst(new THREE.Vector3(boss.position.x+origin.x,.45,boss.position.z+origin.z),10,1.3);}
    }
  }
  syncSuns(manager,time=0){
    for(const source of manager.suns){
      const sun=this.suns[source.index],finalSun=this.finalReady===source.index;
      sun.group.visible=source.state==='sky'&&!(this.finalStarted&&finalSun);sun.fall=0;
      const position=finalSun?{x:0,y:58,z:-3}:source.position;sun.base.set(position.x,position.y,position.z);sun.group.position.copy(sun.base);sun.group.position.y+=Math.sin(time*.2+source.index)*1.2;
      const attacking=manager.telegraphSun===source.index;sun.core.material.color.setRGB(5,attacking?4.7:2.35,attacking?2:.45);sun.halo.material.uniforms.broken.value=attacking?1:0;
      sun.group.scale.setScalar(attacking?1.12+Math.sin(time*10)*.045:1);
    }
  }
  syncJinwu(manager,dt,time){
    const living=new Set();
    for(const session of manager.activeBirds){
      living.add(session.index);let view=this.jinwuViews.get(session.index);
      if(!view){view=buildJinwuView();this.jinwuViews.set(session.index,view);this.earthRoot.add(view.root);}
      view.root.visible=true;view.root.position.set(session.origin.x,0,session.origin.z);view.root.updateMatrixWorld(true);updateJinwuView(view,session.boss,time);
      for(const target of view.targets)target.sunIndex=session.index;
    }
    for(const [index,view] of this.jinwuViews){if(!living.has(index)){disposeJinwuView(view);this.jinwuViews.delete(index);}}
  }
  clearJinwu(){for(const view of this.jinwuViews.values())disposeJinwuView(view);this.jinwuViews.clear();}
  setFinalReady(index){this.finalReady=index;}
  startFinale(index){
    this.setFinalReady(index);this.finalStarted=true;this.suns[index].group.visible=false;
    if(!this.finalBird){this.finalBird=buildJinwuView();this.finalBird.root.name='last-jinwu';this.earthRoot.add(this.finalBird.root);}
    this.finalBird.root.position.set(0,0,0);this.finalBird.root.visible=true;this.finalBird.actor.scale.setScalar(.8);this.finalBird.guard.visible=false;this.finalBird.ring.visible=false;
    this.finaleTarget=new THREE.Vector3(0,37,-3);this.updateFinale({phase:'descent',progress:0,elapsed:0});
  }
  updateFinale({phase,progress=0,elapsed=0,renewal=0,dropBow=false}={}){
    if(!this.finalBird)return;
    const view=this.finalBird,descent=phase==='descent',p=THREE.MathUtils.smoothstep(progress,0,1),height=descent?THREE.MathUtils.lerp(36,1.5,p):1.5;
    view.actor.position.set(0,height,-3);view.actor.rotation.set(-.06,Math.atan2(this.camera.position.x,this.camera.position.z+3)+.23+.076*Math.sin(elapsed*.81),descent?Math.sin(elapsed*5)*.12:Math.sin(elapsed*.8)*.025);
    view.wings.forEach((wing,i)=>wing.rotation.z=(i===0?-1:1)*(descent?Math.sin(elapsed*4)*.31:.17+.075*Math.sin(elapsed*1.34)));
    flexPlumage(view,elapsed,descent?4:5,!descent&&renewal<=0);
    view.weak.material.color.setRGB(3.6,1.37,.18);view.ring.visible=false;view.guard.visible=false;view.anchor.visible=false;view.tether.visible=false;view.fireLight.intensity=3.1+renewal*1.5;view.fireLight.position.set(0,.07,2.73);
    view.root.updateMatrixWorld(true);view.targets[0].anchor.getWorldPosition(this.finaleTarget);for(const target of view.targets)target.active=false;
    if(dropBow)this.dropBow();
    if(this.finalBowStart){
      const t=phase==='lower'?THREE.MathUtils.smoothstep(progress,.5,1):1;
      this.bow.position.lerpVectors(this.finalBowStart.position,this.finalBowStart.target,t);this.bow.quaternion.slerpQuaternions(this.finalBowStart.quaternion,this.finalBowStart.rotation,t);this.bow.scale.setScalar(1);
    }
    if(renewal>0){
      view.actor.position.y=1.5+renewal*56.5;
      view.actor.scale.setScalar(.8*(1-renewal*.6));
      view.wings.forEach((wing,i)=>wing.rotation.z=(i===0?-1:1)*Math.sin(elapsed*5)*.4);
      const last=this.suns[this.finalReady];last.group.visible=renewal>.7;last.group.position.set(0,58,-3);last.base.copy(last.group.position);last.group.scale.setScalar(Math.max(.01,(renewal-.7)/.3));last.core.material.color.set('#fff0b1');last.halo.material.uniforms.broken.value=1;
      view.root.visible=renewal<.95;
    }
    if(phase==='black'||phase==='epilogue'||phase==='complete')view.fireLight.intensity=0;
  }
  dropBow(){
    if(this.finalBowStart)return;
    this.scene.updateMatrixWorld(true);this.scene.attach(this.bow);for(const hand of this.bowHands)hand.visible=false;this.heldArrow.visible=false;
    this.finalBowStart={position:this.bow.position.clone(),quaternion:this.bow.quaternion.clone(),target:new THREE.Vector3(this.camera.position.x+.55,.52,this.camera.position.z-1.1),rotation:new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,-.6))};
  }
  dustBurst(pos,count=65,radius=3){
    if(!this.dustTexture){
      const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');
      const rand=rng(195);
      for(let i=0;i<68;i++){
        const angle=i*2.4,r=Math.sqrt(rand()),x=32+23*r*Math.cos(angle),y=32+13*r*Math.sin(angle);
        const gradient=ctx.createRadialGradient(x,y,0,x,y,5+rand()*7);
        gradient.addColorStop(0,'rgba(255,255,255,.28)');gradient.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=gradient;ctx.fillRect(x-12,y-12,24,24);
      }
      this.dustTexture=new THREE.CanvasTexture(canvas);
    }
    const positions=new Float32Array(count*3),velocity=[];
    for(let i=0;i<count;i++){
      const a=i*2.39996,r=Math.random()*radius;positions.set([pos.x+Math.cos(a)*r,.44+Math.random()*.3,pos.z+Math.sin(a)*r],i*3);
      velocity.push(new THREE.Vector3(Math.cos(a)*(2+Math.random()*3),.7+Math.random()*2,Math.sin(a)*(2+Math.random()*3)));
    }
    const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3));
    const points=new THREE.Points(geo,new THREE.PointsMaterial({color:'#bfa980',map:this.dustTexture,size:1.84,transparent:true,opacity:.48,depthWrite:false}));
    this.scene.add(points);this.impactParticles.push({points,velocity,life:0,max:2.7,gravity:.65,drag:1.25,opacity:.48});
  }
  burst(pos,color='#ffd590',count=35,scale=1){
    const positions=new Float32Array(count*3),velocity=[];
    for(let i=0;i<count;i++){positions.set([pos.x,pos.y,pos.z],i*3);velocity.push(new THREE.Vector3((Math.random()-.5)*16,Math.random()*15-3,(Math.random()-.5)*16).multiplyScalar(scale));}
    const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3));
    const m=new THREE.PointsMaterial({color,map:softSpot(),size:.24*scale,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
    const points=new THREE.Points(geo,m);this.scene.add(points);this.impactParticles.push({points,velocity,life:0,max:1.5+scale*.2});
  }
  reset(){
    this.clearJinwu();this.finalReady=null;this.finalStarted=false;this.finalBowStart=null;this.cold=0;this.bossView=null;
    if(this.finalBird)this.finalBird.root.visible=false;
    this.enterEarth();
    this.suns.forEach((s,i)=>s.base.set(SUN_POSITIONS[i].x,SUN_POSITIONS[i].y,SUN_POSITIONS[i].z));
    updateOverworld(this.overworld,0,{renewal:0,camera:this.camera});
    for(const view of this.bossViews.values())view.root.visible=false;this.theme='earth';this.setArrowType(this.heldArrow,'normal',true);
    for(const s of this.suns){s.group.visible=true;s.group.position.copy(s.base);s.group.scale.setScalar(1);s.fall=0;s.core.material.color.setRGB(5,2.35,.45);s.halo.material.uniforms.broken.value=0;}
    for(const t of this.targets){t.group.visible=true;t.group.scale.setScalar(1);}
    for(const p of this.impactParticles){this.scene.remove(p.points);p.points.geometry.dispose();p.points.material.dispose();}this.impactParticles=[];
    this.fallingSuns=[];this.dangerGroup.visible=false;this.shoots.visible=false;
  }
  update(dt,time,{cool=0,charge=0,drawTime=0,speed=0,playing=false,recoil=0,celestial=null,cold=0,renewal=0}={}){
    if(this.location==='heaven'){this.updateCelestial(dt,time,celestial||{});return;}
    this.cool=THREE.MathUtils.damp(this.cool,cool,1.3,dt);
    this.skyMaterial.uniforms.cool.value=this.cool;
    this.scene.fog.color.set('#e79552').lerp(new THREE.Color('#839f9b'),this.cool);
    this.hemi.color.set('#b4cad5').lerp(new THREE.Color('#c5dfdf'),this.cool);this.sunLight.color.set('#ffc380').lerp(new THREE.Color('#fff1ce'),this.cool);this.sunLight.intensity=4.7-this.cool*1.8;
    this.floorTop.material.color.set('#ffdfb3').lerp(new THREE.Color('#eee6cf'),this.cool*.6);
    const water=this.theme==='water',wind=this.theme==='wind';
    this.skyMaterial.uniforms.theme.value=water?1:wind?2:0;this.scene.fog.density=water?.012:wind?.006:.0059;
    this.floorTop.material.metalness=water?.35:0;this.floorTop.material.roughness=water?.3:.9;
    this.rim.color.set(water?'#80cab5':wind?'#d9c78b':'#e59b49');this.rim.intensity=water?1.5:1.2;
    if(water||wind){
      this.scene.fog.color.set(water?'#639390':'#978759');this.hemi.color.set(water?'#7ebcb0':'#e5d6a2');
      this.sunLight.color.set(water?'#9bcec2':'#ffdf9b');this.sunLight.intensity=water?1.5:2.4;
      this.floorTop.material.color.set(water?'#28473e':'#9b8c5f');
    }
    this.cold=THREE.MathUtils.damp(this.cold||0,cold,1.2,dt);
    const darkness=this.cold*(1-renewal);
    this.skyMaterial.uniforms.cold.value=this.cold;this.skyMaterial.uniforms.renewal.value=renewal;
    this.scene.fog.color.lerp(new THREE.Color('#172e50'),darkness).lerp(new THREE.Color('#b3c9b1'),renewal);
    this.hemi.color.lerp(new THREE.Color('#7594c8'),darkness).lerp(new THREE.Color('#f5ebc7'),renewal);
    this.hemi.groundColor.set('#46424a').lerp(new THREE.Color('#16253c'),darkness).lerp(new THREE.Color('#455b32'),renewal);
    this.hemi.intensity=1.59-darkness*.43+renewal*.15;
    this.sunLight.color.lerp(new THREE.Color('#7192c0'),darkness).lerp(new THREE.Color('#ffe5a1'),renewal);
    this.sunLight.intensity=(this.sunLight.intensity*(1-darkness*.7))*(1-renewal)+2.5*renewal;
    this.scene.environmentIntensity=.58-darkness*.36+renewal*.15;
    this.rim.intensity=(.46-darkness*.04)*(1-renewal)+1.1*renewal;
    this.groundMaterial.color.set('#b59e89').lerp(new THREE.Color('#738167'),this.cool*.3).lerp(new THREE.Color('#3c4c5b'),darkness*.65).lerp(new THREE.Color('#6f8954'),renewal);
    this.floorTop.material.color.lerp(new THREE.Color('#566879'),darkness*.6).lerp(new THREE.Color('#b1a37c'),renewal);
    this.sunLight.position.set(this.camera.position.x+43,44,this.camera.position.z-64);this.sunLight.target.position.set(this.camera.position.x,0,this.camera.position.z);
    this.overworld.dust.tint.value.copy(this.scene.fog.color).multiplyScalar(1.6);
    updateOverworld(this.overworld,time,{renewal,camera:this.camera});
    this.ash.position.set(this.camera.position.x,0,this.camera.position.z);
    this.heat.uniforms.time.value=time;this.heat.uniforms.heat.value=(1-this.cool)*(1-darkness)*(1-renewal);
    for(const s of this.suns){s.halo.material.uniforms.time.value=time;s.halo.lookAt(this.camera.position);s.core.rotation.y=time*.04+s.index;if(!s.fall){s.group.position.y=s.base.y+Math.sin(time*.2+s.index)*1.2;}else{s.fall+=dt;s.group.position.y-=dt*(3+s.fall*9);s.group.position.x+=dt*Math.sin(s.index)*5;s.group.scale.setScalar(Math.max(0,1-s.fall/3.1));if(s.fall>3.1)s.group.visible=false;}}
    for(const t of this.targets){t.group.position.y=t.baseY+Math.sin(time*1.2+t.index)*.15;t.rim.rotation.z=time*.08;}
    const ash=this.ash.geometry.attributes.position;for(let i=0;i<ash.count;i++){ash.setX(i,((ash.getX(i)+42.5+dt*(wind?18:.35))%85)-42.5);ash.setY(i,(ash.getY(i)+dt*this.ash.userData.vel[i])%26);}ash.needsUpdate=true;this.ash.material.opacity=wind?.62:water?.25:.5-this.cool*.32;this.ash.material.color.set(water?'#96c6b8':wind?'#e6d3a0':'#edc18b');this.ash.material.size=wind?.185:.095;
    this.bow.visible=playing;
    if(this.bow.parent===this.camera){
    const bob=Math.sin(time*9)*speed*.006;
    const strain=Math.min(Math.max(0,drawTime-2.6)*.0016,.012);
    this.bow.scale.setScalar(this.heldBowScale());
    this.bow.position.set(this.heldBowOffset().x-charge*.09+Math.sin(time*25)*strain,-.335+charge*.04+bob+recoil*.07,-.95+charge*.10+recoil*.1);
    this.bow.rotation.z=-.18+charge*.08;this.bow.rotation.x=Math.sin(time*2)*.007+bob;
    const stringPos=this.string.geometry.attributes.position;stringPos.setXYZ(1,-.04,0,.08+charge*.34);stringPos.needsUpdate=true;
    this.heldArrow.position.z=.1+charge*.34;this.heldArrow.visible=recoil<.3;
    }
    for(let i=this.impactParticles.length-1;i>=0;i--){const p=this.impactParticles[i];p.life+=dt;const a=p.points.geometry.attributes.position;for(let j=0;j<a.count;j++){if(p.drag)p.velocity[j].multiplyScalar(Math.exp(-dt*p.drag));p.velocity[j].y-=dt*(p.gravity??3);a.setXYZ(j,a.getX(j)+p.velocity[j].x*dt,a.getY(j)+p.velocity[j].y*dt,a.getZ(j)+p.velocity[j].z*dt);}a.needsUpdate=true;p.points.material.opacity=Math.max(0,1-p.life/p.max)*(p.opacity??1);if(p.life>p.max){this.scene.remove(p.points);p.points.geometry.dispose();p.points.material.dispose();this.impactParticles.splice(i,1);}}

  }
  render(){if(this.effectEnabled)this.composer.render();else this.renderer.render(this.scene,this.camera);}
  updateSampling(){
    const {width,height}=this.renderer.domElement;
    this.aa.uniforms.resolution.value.set(1/width,1/height);
  }
  resize(){this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.composer.setSize(innerWidth,innerHeight);this.updateSampling();}
}
