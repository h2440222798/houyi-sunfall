import * as THREE from 'three';
import {finish,gilt,relief,lit,group,put,post,ring,oval,form,stroke,weld,surface,tau,seedRandom} from './carving.js';

function incisor(parent,m,side,base,length){
  const [x,y,z]=base;
  return stroke(parent,m,[[x,y,z],[x+.15*side,y+length*.17,z+.45],
    [x+.29*side,y+length*.56,z+.51],[x+.35*side,y+length,z+.32]],
    [.198,.216,.17,.104,.043,.001],14,22);
}

export function carveGiant(body){
  const black=finish('#392526','marble'),skin=finish('#c07a59','rock',1,{bump:.57,gain:1.46});
  const armor=relief([3,1]),gold=gilt(),bone=finish('#fff1cc','marble'),red=finish('#91251c','marble');
  const eyes=lit('#ff5d1d',4),mane=finish('#743b33','feather',1,{gain:2.4});
  const torso=group(body),legs=[],arms=[];
  form(torso,skin,[[1.94,.95,.8],[2.26,1.46,.92],[2.96,1.22,.87],
    [3.51,1.35,.89],[4.27,1.74,1],[4.81,1.94,.87],[5.22,1.46,.8],[5.62,.73,.59]],32);
  form(torso,red,[[1.52,1.71,1.16,0,0,.07],[1.76,1.69,1.1,0,0,.065],[2.65,1.38,1.04,0,0,.035]],56);
  form(torso,armor,[[2.26,1.57,1.08],[2.52,1.51,1.036],[2.86,1.31,.972]]);
  for(const [y,w] of [[2.27,1.56],[2.85,1.32]]){
    const rim=ring(torso,gold,0,y,0,w,.056);rim.scale.y=.72;rim.rotation.x=Math.PI/2;
  }
  const plate=finish('#ffdfa1','bronze',1,{roughness:.41,metalness:.45});
  oval(torso,plate,0,2.53,1.09,.52,.49,.17,24);
  const mantle=group(torso,0,4.082,1.032);
  ring(mantle,gold,0,.048,.143,.29,.036);
  oval(mantle,red,0,.048,.133,.253,.254,.089,20);
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const t=i/5;
      stroke(mantle,i%2?armor:gold,[[.098*s,.14+t*.029,.097],[s*.834,t*.16-.137,.134],[s*1.57,.18+.32*t,-.48]],[.044,.044,.042]);
    }
    for(let j=0;j<3;j++){
      const pendant=group(torso,s*(.51+j*.397),2.291,1.085-.122*j);
      pendant.rotation.y=s*(j+1)*.25;
      form(pendant,armor,[[-.68,.195,.04,.08],[-.61,.201,.05,.09],[0,.193,.04]],16);
      ring(pendant,gold,0,-.456,.144,.115,.016,14);
    }
  }
  // Cheek planes, recessed muzzle and a mane of swept spikes.
  oval(torso,mane,0,5.64,-.36,1.35,1.46,1.11,28);
  form(torso,skin,[[4.78,.53,.53,.51],[5.03,.85,.89,.42],[5.56,.87,.9,.38],[5.77,1.1,.92,.28],
    [6.09,.98,.94,.19],[6.55,.92,.74,.13],[6.87,.48,.54],[6.94,.03,.03]],36);
  oval(torso,black,0,5.22,1.22,.72,.262,.25);
  oval(torso,skin,0,5.02,1.15,.71,.18,.346);
  oval(torso,skin,0,5.53,1.23,.58,.36,.437);
  oval(torso,black,0,5.57,1.58,.405,.224,.147);
  const random=seedRandom(83);
  for(const s of [-1,1]){
    // Broad chest, separated abdominal mass and straps.
    oval(torso,skin,s*.81,4.46,.78,.92,.55,.41,22).rotation.z=s*.135;
    for(let i=0;i<3;i++)oval(torso,skin,s*.364,3.15+i*.298,.821,.37+i*.05,.21,.162);
    stroke(torso,armor,[[s*.47,5.18,.6],[s*1.27,4.93,.98],[s*1.53,4.42,.95],[s*1.07,3.95,.79],[s*.33,3.16,1.00]],[.13,.17,.131,.105,.08]);
    oval(torso,skin,s*.161,5.58,1.71,.074,.094,.033);
    for(let j=0;j<4;j++){
      const fang=post(torso,bone,s*(.063+j*.13),5.31,1.451-j*.026,.007,.165,.068,10);
      fang.rotation.x=-.12;
    }
    oval(torso,black,s*.724,5.92,1.006,.316,.213,.118).rotation.z=s*.32;
    oval(torso,eyes,s*.716,5.89,1.119,.167,.064,.052).rotation.z=s*.3;
    stroke(torso,armor,[[s*.26,5.918,1.15],[s*.79,6.124,1.017],[s*1.235,6.276,.691]],[.087,.215,.02]);
    incisor(torso,bone,s,[s*.57,5.02,1.204],1.19);
    stroke(torso,bone,[[s*.706,6.38,.08],[s*1.36,6.45,.067],[s*1.72,6.9,-.16],[s*1.76,7.46,-.41],[s*1.61,7.69,-.65]],[.348,.266,.196,.099,.001],16,24);
    ring(torso,gold,s*1.12,5.64,.35,.271,.046);
    for(let i=0;i<24;i++){
      const a=random()*2.2-1,px=s*(1.03+random()*.31),y=5.9+a;
      stroke(torso,mane,[[s*.76,y-.1,.23],[px,y,.12],[px*1.12,y+.33*a,-.39],[px*(1.2+random()*.4),y+.69*a,-.67-random()*.62]],[.19,.175,.114,.001],6,9);
    }
    const leg=group(body,s*.92,2.11,0);
    form(leg,skin,[[-1.9,.41,.51],[-1.32,.531,.508],[-.95,.47,.493,.136],[-.51,.64,.634],[.29,.675,.731]]);
    form(leg,armor,[[-1.83,.526,.579],[-1.26,.583,.59],[-1.037,.594,.612,.073]]);
    oval(leg,black,0,-1.876,.18,.59,.298,.79);
    for(let i=-1;i<2;i++)stroke(leg,bone,[[.3*i,-1.934,.692],[.318*i,-1.946,.91],[.36*i,-2.065,1.13]],[.119,.126,.003],9,10);
    legs.push(weld(leg));
    const arm=group(body,s*1.995,4.64,0);
    form(arm,skin,[[-2.77,.37,.387,.41],[-2.29,.502,.533,.27],[-1.93,.54,.611,.045],
      [-1.36,.426,.491,-.151],[-.78,.552,.696],[0,.648,.724],[.31,.571,.614]],24);
    form(arm,armor,[[-2.6,.49,.48,.37],[-1.95,.612,.648,.085]]);
    for(const [y,z,r] of [[-2.62,.384,.48],[-1.96,.074,.635]])ring(arm,gold,0,y,z,r,.055).rotation.x=1.92;
    oval(arm,skin,0,-2.863,.524,.48,.427,.56);
    for(let j=0;j<4;j++)stroke(arm,skin,[[s*.24,-2.74,.08+j*.25],[s*.345,-3.09,.122+j*.25],[s*.176,-3.33,.157+j*.25],[-s*.16,-3.257,.16+j*.25]],[.135,.151,.14,.073]);
    oval(arm,armor,0,.07,0,.985,.774,.992,26);
    for(let j=0;j<4;j++)stroke(arm,bone,[[s*.37,.39,.58-j*.38],[s*.78,.76,.62-j*.42],[s*(1.01+j*.12),1.24,.57-j*.48]],[.165,.146,.002],10);
    const lip=ring(arm,gold,0,-.13,.015,.963,.05);lip.rotation.x=1.57;
    arms.push(weld(arm));
  }
  weld(torso);
  const spear=group(arms[1],.02,-2.92,.55);
  post(spear,black,0,2.01,0,.078,7.47,.09);
  for(const y of [-1.62,1.1,4.9,5.58])post(spear,armor,0,y,0,.112,.39);
  const fin=post(spear,bone,0,6.46,0,.38,1.67,0,6);fin.scale.z=.46;
  form(spear,red,[[4.83,.317,.291,0,0,.26],[5.22,.221,.187],[5.62,.114,.115]]);
  weld(spear);
  return {legs,arms,spear};
}

export function dragonHead(head,skin,index){
  const face=group(head),bone=finish('#ebddb4','marble'),ridge=relief([2,1]);
  const iris=lit(index===0?'#ff701a':'#75ffe5',4);
  const dark=finish('#291729','marble');
  oval(face,skin,0,.19,-.16,1.36,1.04,1.41,30);
  oval(face,dark,0,-.21,.671,1.056,.64,.865,24);
  oval(face,skin,0,.62,.82,.872,.483,.864,24);
  oval(face,skin,0,-.91,.72,.94,.237,1.07,24);
  for(const s of [-1,1]){
    oval(face,skin,s*.46,.634,1.351,.353,.242,.378);
    oval(face,dark,s*.45,.733,1.642,.154,.093,.094);
    oval(face,dark,s*.884,.553,.81,.357,.215,.173).rotation.z=s*.44;
    oval(face,iris,s*.88,.567,.962,.173,.09,.075).rotation.z=s*.39;
    stroke(face,ridge,[[s*.355,.57,1.24],[s*1.031,.842,.828],[s*1.632,1.17,.08]],[.134,.204,.01]);
    // Forked antlers and thin whiskers.
    stroke(face,bone,[[s*.704,.833,-.22],[s*1.129,1.5,-.643],[s*1.323,1.65,-1.24],[s*1.2,2.03,-1.939]],[.25,.177,.1,.001],12,18);
    stroke(face,bone,[[s*1.02,1.4,-.575],[s*1.405,1.936,-.64],[s*1.471,2.36,-.842]],[.125,.077,.002],10);
    stroke(face,ridge,[[s*.642,.582,1.24],[s*1.12,.277,1.563],[s*1.85,.163,1.84],[s*2.47,.453,1.64],[s*2.768,.235,1.16]],[.066,.048,.036,.026,.005],7,19);
    for(let i=0;i<8;i++){
      const y=i*.231-.81;
      stroke(face,i%2?skin:ridge,[[s*.686,y,.042],[s*1.213,y-.225,-.18],[s*(1.42+i*.063),y-.24+i*.063,-1.16]],[.26,.259,.001],9,10);
      const x=s*(.22+i*.103),z=1.68-i*i*.014;
      post(face,bone,x,-.755,z,.115,.286,.009,10);
      if(i<5)post(face,bone,x,.212,z-.06,.005,.356,.104,10);
    }
    stroke(face,bone,[[s*.764,.46,1.371],[s*.851,.133,1.595],[s*.853,-.234,1.64],[s*.773,-.522,1.526]],[.153,.116,.069,.005],11);
  }
  weld(face);
}

// A single continuous skin along each moving spine. Reuse its vertex buffers.
export function serpentNeck(root,skin){
  const cols=20,rows=20;
  const geometry=surface(cols,rows,(u,v)=>[0,v,0,u,v*1.65]);
  const mesh=put(root,geometry,skin);
  mesh.frustumCulled=false;
  const spine=new THREE.CatmullRomCurve3([]),tangent=new THREE.Vector3();
  const normal=new THREE.Vector3(),side=new THREE.Vector3(),center=new THREE.Vector3();
  const across=new THREE.Vector3(1,0,0);
  function bend(base,mid,upper,end){
    spine.points=[base,mid,upper,end];
    const positions=geometry.attributes.position;
    for(let j=0;j<=rows;j++){
      const t=j/rows,r=1.12-.54*t+.22*t**7;
      spine.getPoint(t,center);spine.getTangent(t,tangent);
      normal.crossVectors(across,tangent).normalize();side.crossVectors(tangent,normal);
      for(let i=0;i<=cols;i++){
        const a=i*tau/cols,s=r*Math.sin(a),c=r*Math.cos(a);
        positions.setXYZ(j*(cols+1)+i,center.x+s*side.x+c*normal.x,center.y+s*side.y+c*normal.y,center.z+s*side.z+c*normal.z);
      }
    }
    positions.needsUpdate=true;geometry.computeVertexNormals();
  }
  return {mesh,bend};
}
