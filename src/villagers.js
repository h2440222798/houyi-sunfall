import * as THREE from 'three';
import {finish,group,put,oval,form,post,ring,lit,stamp,stroke,weld,surface,seedRandom} from './carving.js';

// Both portraits share a neutral, front-facing atlas. Map the cheeks onto
// the curved cranium and sculpt the profile before computing vertex normals.
function headModel(parent,elder,p,skin){
  const head=group(parent,0,1.76,.018);
  const hair=finish(elder?'#9d968e':'#2f2422','marble');
  const face=finish('#fff5ee','villagers',1,{gain:1.18});
  const gaussian=(x,spread)=>Math.exp(-x*x/(spread*spread));
  const geo=surface(80,52,(u,v)=>{
    const a=(u-.5)*Math.PI*2,k=Math.sin((v-.5)*Math.PI),f=Math.cos((v-.5)*Math.PI);
    const y=.145*k;
    const x=.103*Math.sin(a)*f*(1-.13*Math.max(0,-k));
    const center=Math.max(0,Math.cos(a));
    const nose=gaussian(x,.015)*(.035*gaussian(y+.034,.02)+.016*gaussian(y,.042));
    const socket=gaussian(Math.abs(x)-.036,.023)*gaussian(y-.01,.016);
    const lip=.012*gaussian(x,.042)*gaussian(y+.071,.021);
    const z=.119*Math.cos(a)*f-.009+center*(nose+lip-.009*socket+.023*gaussian(y+.096,.044));
    const sx=(elder?.507:.506)+x*2.76;
    const sy=.563+y*3.25;
    return [x,y,z,((elder?0:1)+(center>0?sx:.12+u*.65))*.5,center>0?Math.min(.996,sy):.987];
  });
  put(head,geo,face);
  oval(head,hair,0,.029,-.046,.108,.127,.098,28);
  oval(head,hair,0,.132,-.055,.066,.058,.066,24).rotation.x=.45;
  post(head,p.bronze,0,.126,-.053,.065,.026,.057,24);
  stroke(head,p.gold,[[-.092,.146,-.055],[0,.151,-.057],[.102,.14,-.05]],[.003,.005,.002],6);
  for(const s of [-1,1]){
    oval(head,skin,.1*s,-.012,.002,.021,.04,.017).rotation.z=-.14*s;
    oval(head,hair,.098*s,.028,.011,.012,.055,.023).rotation.x=.32;
    for(let j=0;j<8;j++){
      const x=s*(.09-j*.002);
      stroke(head,hair,[[x,.059,-.016],[x*1.14,.025,-.037],[x*.86,-.108,-.08],[x*.81,-.17-j*.009,-.1]],[.01,.012,.008,.0002],5,9);
    }
  }
  if(elder){
    const rand=seedRandom(35);
    const silver=finish('#ede4d6','marble');
    form(head,hair,[[-.294,.004,.003,.119],[-.243,.042,.022,.111],[-.148,.066,.032,.083],[-.087,.077,.044,.061]],28);
    for(let i=0;i<100;i++){
      const v=rand()*2-1,x=v*.077,length=.23-.12*Math.abs(v)+rand()*.044;
      stroke(head,i%7?hair:silver,[[x,-.071+.028*Math.abs(v),.103-.061*v*v],
        [x*.97,-.128,.112-.058*v*v],[x*.74,-length-.017,.13-.036*v*v],[x*.42+.004,-length-.086,.14]],[.009,.009,.006,.0001],5,10);
    }
  }
  return weld(head);
}

export function villager(parent,id,x,z,p){
  const elder=id==='elder',root=group(parent,x,.36,z),body=group(root);
  root.name='villager-'+id;
  root.rotation.y=elder?.74:-.67;
  const cloth=finish(elder?'#257570':'#ae6443','linen',[5,4],{bump:.48,gain:1.56});
  const lining=finish(elder?'#e1b077':'#ce6039','linen',2,{gain:1.74});
  const skin=finish('#c28760','marble',1,{bump:.13});
  const boots=finish('#ddae9e','timber',1,{bump:.24});
  const belt=finish('#fff1dc','hide',1,{bump:.28});
  const head=headModel(root,elder,p,skin);
  post(body,skin,0,1.59,0,.083,.23,.074);
  for(const s of [-1,1]){
    const leg=group(body,.125*s,0,0);
    leg.rotation.y=s*.18;
    oval(leg,boots,0,.066,.041,.088,.069,.158);
    form(leg,boots,[[.042,.076,.095],[.19,.068,.087],[.33,.094,.103],[.5,.088,.094],[.67,.109,.112],[.95,.103,.115]],24);
    for(let j=0;j<5;j++)ring(leg,belt,0,.16+.043*j,0,.082+j*.004,.007,20).rotation.x=Math.PI/2+.13;
  }
  const hem=elder?.19:.58;
  form(body,cloth,[[hem,.32,.224,0,0,.087],[hem+.14,.303,.204,0,0,.085],[.94,.234,.16,0,0,.04],[1.14,.202,.15],[1.23,.24,.17,0,0,.06],[1.42,.276,.161,0,0,.03],[1.493,.249,.13],[1.56,.13,.116],[1.578,.067,.069]],64);
  form(body,lining,[[hem-.01,.323,.227,0,0,.087],[hem+.038,.32,.225,0,0,.087]],64);
  form(body,belt,[[1.029,.228,.178],[1.138,.221,.174]]);
  for(const y of [1.04,1.13])form(body,p.bronze,[[y,.231,.181],[y+.012,.23,.18]]);
  stamp(body,p.mask,0,1.086,.186,.067);
  form(body,p.bronze,[[hem+.038,.323,.226,0,0,.087],[hem+.062,.322,.226,0,0,.087]],64);
  for(let i=0;i<3;i++){
    stroke(body,lining,[[.04+i*.018,1.046,.18],[.077+i*.021,.811,.189],[.102+i*.025,.766,.261],[.138+i*.019,elder?.53+i*.028:.678,.255]],[.011,.014,.009,.001]);
  }
  const seam=put(body,surface(3,10,(u,v)=>{
    const a=.33+u*.58-v*.64;
    const w=.321-.092*v,d=.235-.066*v;
    return [Math.sin(a)*w,hem+.03+v*(1.047-hem),Math.cos(a)*d+.008+.009*Math.sin(v*8+u*5)];
  }),cloth);
  seam.material.side=THREE.DoubleSide;
  for(const s of [-1,1]){
    stroke(body,lining,[[s*.078,1.574,.045],[s*.097,1.52,.119],[s*.025,1.37,.17],[-s*.151,1.15,.127]],[.041,.037,.034,.023]);
    const holds=elder&&s>0;
    const ax=s*.254,elbow=[s*.329,1.17,.015],wrist=holds?[.375,1.185,.36]:elder?[s*.302,.916,.135]:[s*.194,1.045,.195];
    stroke(body,cloth,[[s*.177,1.46,0],[ax,1.428,0],elbow,wrist],[.118,.119,.111,elder?.122:.08],18,22);
    const cuff=group(body,...wrist);cuff.rotation.x=holds?-1.56:elder?-.22:-.97;cuff.rotation.z=elder?0:-s*.47;
    post(cuff,lining,0,.02,0,elder?.123:.084,.051,elder?.119:.087,24);
    post(cuff,belt,0,-.026,0,.058,.08,.063);
    oval(cuff,skin,0,-.082,.002,.048,.073,.041);
    for(let j=0;j<4;j++){
      const xx=j*.019-.027;
      stroke(cuff,skin,[[xx,-.084,.024],[xx,-.14,.03],[xx,-.164,.004]],[.013,.014,.009],7,8);
    }
    for(let j=0;j<3;j++)ring(cuff,p.bronze,0,.013+.019*j,0,elder?.124:.086,.006,22).rotation.x=Math.PI/2;
    if(!elder){
      // Tufts of the hunter's mantle, gathered along the shoulder seams.
      const r=seedRandom(s+54);
      for(let i=0;i<70;i++){
        const a=r()*Math.PI,t=r(),dx=s*(.06+.24*t),dz=.155*Math.cos(a);
        stroke(body,i%3?boots:lining,[[dx*.84,1.56-.07*t,dz*.69],[dx,1.525-.09*t,dz],[dx*1.24,1.369-.123*t-r()*.12,dz*1.18]],[.036,.046,.0003],5,7);
      }
    }
  }
  if(elder){
    stroke(body,p.wood,[[.398,0,.42],[.38,1.08,.46],[.372,1.49,.46],[.41,1.64,.44]],[.031,.027,.038,.02],10,18);
    oval(body,p.bronze,.404,1.61,.44,.058,.086,.058);
    for(let j=0;j<4;j++)post(body,p.gold,.372,1.45+j*.02,.46,.039,.009);
  }else{
    stroke(body,belt,[[-.256,1.482,.15],[-.119,1.322,.181],[.072,1.192,.157],[.205,1.083,.084]],.035);
    oval(body,belt,.231,1.015,.054,.079,.116,.097);
  }
  weld(body);
  const marker=group(root,0,2.36,0);
  const gem=lit('#ffcf70',2.6);
  ring(marker,gem,0,0,0,.11,.009,4);
  put(marker,new THREE.OctahedronGeometry(.044),gem);
  return {id,root,head,body,marker,position:{x,y:2.3,z},label:elder?'村长':'猎人'};
}

export function animateVillager(n,time,camera){
  const t=time*1.7+(n.id==='elder'?0:2.7);
  n.marker.position.y=2.34+Math.sin(t)*.044;
  n.head.position.y=1.76+Math.sin(t)*.006;
  n.body.scale.y=1+Math.sin(t)*.0037;
  n.head.rotation.x=-.047+Math.sin(t*.57)*.024;
  if(camera){
    const dx=camera.position.x-n.root.position.x,dz=camera.position.z-n.root.position.z;
    const facing=Math.atan2(dx,dz),distance=Math.hypot(dx,dz);
    if(distance<5)n.root.rotation.y=facing;
    const diff=facing-n.root.rotation.y;
    n.head.rotation.y=THREE.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-.38,.38);
    n.marker.rotation.y=diff;n.marker.visible=distance>2.2&&distance<36;
  }
}
