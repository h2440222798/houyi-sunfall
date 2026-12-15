import * as THREE from 'three';
import {finish,gilt,relief,lit,group,put,ring,oval,form,stroke,post,stamp,weld,surface,tau} from './carving.js';

// Local coordinates of the ceremonial phoenix and its swept gilt plumage.
function phoenix(parent,p){
  const b=group(parent);
  oval(b,p.gold,.006,.018,.008,.042,.066,.034);
  stroke(b,p.gold,[[0,0,.01],[.01,.046,.01],[.057,.088,.015],[.06,.128,.017]],[.035,.025,.015,.021]);
  oval(b,p.gold,.061,.132,.017,.022,.02,.021);
  stroke(b,p.gold,[[.07,.136,.018],[.092,.131,.016],[.116,.115,.016]],[.013,.008,.0005]);
  oval(b,p.eye,.061,.135,.038,.005,.005,.003);
  for(let i=0;i<3;i++)stroke(b,p.gold,[[.055,.14,.025],[.028,.158+i*.009,.022],[.006+i*.012,.177+i*.009,.015]],[.007,.004,.0003],6);
  for(let i=0;i<10;i++){
    const t=i/9,s=.84-t*.32;
    const a=[.008,.014,.032],mid=[-.062*s,.055+t*.072,.041-t*.024];
    const end=[-.2*s+.128*t,.22-.12*(1-t)**2+.013*Math.sin(i*.6),.018-t*.022];
    stroke(b,i%3===0?p.gold:p.fine,[a,mid,end],[.006,.016,.012,.00025],8,11);
    stroke(b,p.gold,[[a[0],a[1],a[2]+.008],[mid[0],mid[1],mid[2]+.015],end],[.005,.002,.0001],5,9);
  }
  for(let i=0;i<6;i++)stroke(b,p.gold,[[-.016,.025,.025],[.004+i*.004,-.026,.044],[.02+i*.012,-.09+i*.005,.018]],[.007,.009,.0003],7);
}

function limb(root,p,sign){
  const part=group(root);
  part.rotation.x=sign===1?0:Math.PI;
  const path=new THREE.CatmullRomCurve3([
    [0,.08,0],[.028,.19,-.018],[.146,.33,-.062],[.193,.47,-.077],
    [.152,.61,-.051],[.04,.706,.028],[-.025,.759,.079]
  ].map(([x,y,z])=>new THREE.Vector3(x,y,z*sign)));
  function point(t,across,depth){
    const c=path.getPoint(t),tangent=path.getTangent(t);
    const w=.046-.022*t+.013*Math.sin(3*Math.PI*t)+.006*Math.sin(13*t);
    return [c.x+across*w*tangent.y,c.y-across*w*tangent.x,c.z+depth*sign*(.031-.014*t)];
  }
  put(part,surface(22,72,(u,t)=>point(t,Math.sin(tau*u),Math.cos(tau*u)*sign)),p.red);
  for(const s of [-1,1]){
    const pts=Array.from({length:22},(_,i)=>point(i/21,s*.88,.49));
    stroke(part,p.gold,pts,[.006,.004,.003,.0045],7,50);
  }
  for(const [a,b,m] of [[0,.21,p.fine],[.21,.235,p.gold],[.44,.53,p.fine],[.756,.82,p.fine],[.89,.985,p.gold]]){
    put(part,surface(24,10,(u,v)=>point(a+(b-a)*v,1.075*Math.sin(tau*u),1.11*Math.cos(tau*u)*sign)),m);
    for(const t of [a,b]){
      const c=point(t,0,0),cuff=ring(part,p.gold,...c,.035,.004,28);
      cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),path.getTangent(t));
      cuff.scale.set(.93,1.41-t*.78,1);
    }
  }
  for(let i=0;i<8;i++){
    const t=.065+i*.024;
    stroke(part,p.gold,[point(t,-.76,.71),point(t+.03,0,1.19),point(t,.76,.71)],.0024,5,6);
  }
  const medallion=point(.105,0,1.25);
  const jewel=group(part,...medallion);jewel.rotation.y=sign===1?0:Math.PI;
  ring(jewel,p.gold,0,0,0,.055,.007);stamp(jewel,p.mask,0,0,.003,.052);
  const bird=group(part,-.024,.75,.074*sign);
  bird.rotation.y=sign===1?0:Math.PI;
  phoenix(bird,p);
}

function gauntlet(parent,p){
  const hand=group(parent);
  const leather=finish('#b6a595','timber',1,{bump:.25,roughness:.55});
  const skin=finish('#dda17b','marble',1,{bump:.17,roughness:.72});
  const joint=finish('#482419');
  // Distinct palm, thumb, knuckles and curved finger segments around the grip.
  oval(hand,leather,.043,-.032,.045,.074,.098,.051,28).rotation.z=.33;
  for(let i=0;i<4;i++){
    const h=.027-i*.036,k=i===3?.8:1;
    stroke(hand,skin,[[.064,h,-.022],[.022,h+.014,-.055],[-.036,h+.011,-.043],[-.046,h,.013],[-.014,h-.006,.043]],[.019*k,.021*k,.02*k,.016*k,.012*k],12,20);
    stroke(hand,leather,[[-.047,h,-.02],[-.046,h,.011],[-.015,h-.005,.044]],[.018*k,.019*k,.016*k],10,9);
  }
  stroke(hand,skin,[[.061,-.042,.061],[.046,.018,.072],[.014,.046,.058],[-.034,.043,.042]],[.034,.027,.021,.017],16);
  oval(hand,skin,-.033,.043,.042,.016,.017,.016);
  stroke(hand,joint,[[.08,-.023,.079],[.034,-.021,.094],[-.007,-.009,.084]],.004,6);
  const wrist=group(hand,.07,-.095,.045);wrist.rotation.z=.68;wrist.rotation.x=-.56;
  form(wrist,leather,[[-.63,.13],[-.41,.112],[-.22,.096],[-.1,.069],[0,.062],[.05,.05]]);
  for(const [y,r] of [[-.23,.099],[-.12,.083],[-.069,.075],[-.023,.068]]) {
    post(wrist,p.fine,0,y,0,r,.041,r-.003,28);
    for(const dy of [-.021,.021])ring(wrist,p.gold,0,y+dy,0,r,.004).rotation.x=Math.PI/2;
  }
  weld(hand);
  return hand;
}

export function makeBow(camera){
  const bow=group(camera);bow.name='彤弓';
  const p={gold:gilt(),fine:relief(),red:finish('#c4240c','marble',[1,3],{roughness:.27,metalness:.27,bump:.24}),
    mask:finish('#fff4cb','crow',1,{metalness:.4,roughness:.34}),eye:lit('#f69b3f',2.6)};
  const base=group(bow);
  for(const side of [-1,1])limb(base,p,side);
  post(base,finish('#3d221b'),0,0,0,.038,.228,.038,22);
  for(let i=0;i<10;i++)ring(base,p.fine,0,.095-i*.021,0,.04,.005,22).rotation.x=Math.PI/2;
  weld(base);
  const hand=gauntlet(bow,p);
  const string=new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-.025,-.759,.079),new THREE.Vector3(-.039,0,.08),new THREE.Vector3(-.025,.759,.079)
  ]),new THREE.LineBasicMaterial({color:'#ffe0ac',transparent:true,opacity:.9}));
  string.frustumCulled=false;bow.add(string);
  bow.traverse(o=>{o.castShadow=o.receiveShadow=false;o.frustumCulled=false;});
  return {bow,string,bowHands:[hand]};
}

export function makeArrow(){
  const arrow=new THREE.Group();
  const shaft=post(arrow,finish('#4d2c1b'),0,0,-.32,.007,1,.007,10);shaft.rotation.x=Math.PI/2;
  const tip=post(arrow,lit('#ffe388',2),0,0,-.878,.023,.146,0,8);
  tip.rotation.x=-Math.PI/2;tip.scale.z=.28;
  const metal=gilt();
  for(const side of [-1,1]){
    stroke(arrow,metal,[[0,0,-.938],[side*.018,0,-.859],[side*.026,0,-.82]],[.001,.006,.0005],6,6);
  }
  const vane=finish('#ffeece','marble',1,{side:THREE.DoubleSide});
  for(let i=0;i<3;i++){
    const feather=put(arrow,surface(1,6,(u,v)=>[u*.036*Math.sin(Math.PI*v)**.6,0,.18-v*.197]),vane);
    feather.rotation.z=i*tau/3;
  }
  const coil=ring(arrow,lit('#acefd2'),0,0,-.55,.022,.006,16);coil.visible=false;
  const trail=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,.2),new THREE.Vector3(0,-.08,2.8)]),new THREE.LineBasicMaterial({color:'#d3d9b0',transparent:true,opacity:.65}));
  trail.visible=false;arrow.add(trail);
  arrow.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  arrow.userData={tip,coil,trail};return arrow;
}

