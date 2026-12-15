import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {buildHeavenScene,disposeHeaven,updateHeaven} from '../src/heaven.js';
import {buildJinwuView,disposeJinwuView} from '../src/jinwu-view.js';
import {buildOverworld,updateOverworld} from '../src/overworld.js';
import {buildZaochi,updateZaochi,buildDafeng,buildJiuying,updateJiuying} from '../src/boss-view.js';
import {makeBow} from '../src/divine-bow.js';
import {createBoss} from '../src/bosses.js';
import {resource} from '../src/assets.js';

test('art and narration paths work in the hosted and one-file editions',()=>{
  for(const path of ['art/valley.webp','art/heaven.webp','art/title.webp','art/cover.webp','art/bronze.webp',
    'art/crow.webp','art/scales.webp','art/feather.webp','art/villagers.webp']){
    assert.equal(readFileSync(new URL('../public/'+path,import.meta.url)).toString('ascii',8,12),'WEBP');
    assert.equal(resource(path),'./'+path);
  }
  try{
    globalThis.sunfallBundle={'audio/elder.wav':'data:audio/wav;base64,AA=='};
    assert.equal(resource('audio/elder.wav'),globalThis.sunfallBundle['audio/elder.wav']);
  }finally{delete globalThis.sunfallBundle;}
});

test('the embroidered banners deform while their upper edges stay pinned',()=>{
  const scene=buildHeavenScene();
  const flag=scene.flags[0],pos=flag.geometry.getAttribute('position');
  const upper=new THREE.Vector3().fromBufferAttribute(pos,pos.count-1);
  const lower=new THREE.Vector3().fromBufferAttribute(pos,0);
  updateHeaven(scene,.016,3,{offering:true});
  assert.ok(upper.distanceTo(new THREE.Vector3().fromBufferAttribute(pos,pos.count-1))<.00001);
  assert.ok(lower.distanceTo(new THREE.Vector3().fromBufferAttribute(pos,0))>.01);
  const camera=new THREE.PerspectiveCamera(),{bow,bowHands}=makeBow(camera);
  scene.offerAnchor.add(bow);camera.add(bow);
  updateHeaven(scene,4,7,{departing:true});
  assert.equal(scene.bridge.visible,false);assert.equal(scene.offerAnchor.visible,false);
  disposeHeaven(scene);assert.equal(bow.parent,camera);assert.ok(bowHands.every(h=>h.visible));
});

test('Jiuying spines follow the heads and keep a single finite vertex buffer through submersion',()=>{
  const view=buildJiuying(),boss=createBoss('jiuying');
  const buffers=view.heads.map(h=>h.neck.mesh.geometry.attributes.position);
  for(const phase of ['intro','active','submerge','rising','defeated']){
    boss.phase=phase;
    for(const time of [.001,.15,.9,2]){
      boss.elapsed=time;boss.defeatTime=time;updateJiuying(view,boss,time);
      view.heads.forEach(({head,neck,foam},i)=>{
        assert.equal(foam.visible,head.visible);
        assert.ok(foam.position.toArray().every(Number.isFinite));
        const geo=neck.mesh.geometry;
        assert.equal(head.visible,neck.mesh.visible);
        assert.equal(buffers[i],geo.attributes.position);
        assert.ok(buffers[i].array.every(Number.isFinite));
        assert.ok(geo.attributes.normal.array.every(Number.isFinite));
      });
    }
  }
});

test('the sun crow has three talons and two independent flight joints per wing',()=>{
  const sun=buildJinwuView(),wind=buildDafeng();
  assert.equal(sun.legs.length,3);assert.equal(wind.legs.length,2);
  assert.equal(sun.wings.length,2);
  sun.quills.forEach((tip,i)=>assert.equal(tip.parent,sun.wings[i]));
  const scene=new THREE.Scene();scene.add(sun.root);disposeJinwuView(sun);
  assert.equal(sun.root.parent,null);
});

test('Zaochi feet stay planted on the plaza while the torso breathes',()=>{
  const view=buildZaochi(),boss=createBoss('zaochi'),box=new THREE.Box3();
  for(const time of [0,.75,1.5,2.25,3]){
    updateZaochi(view,boss,time);
    for(const leg of view.legs){
      const sole=box.setFromObject(leg,true).min.y;
      assert.ok(sole>.31&&sole<=.343);
    }
  }
});

test('new growth stays anchored to the same branches at every stage of renewal',()=>{
  const land=buildOverworld(),sprays=land.foliage[0].children[0],tip=new THREE.Matrix4();
  const point=sprays.geometry.attributes.position;
  const mature=new THREE.Vector3().fromBufferAttribute(point,17);
  sprays.getMatrixAt(0,tip);sprays.updateWorldMatrix(true,false);
  const origin=new THREE.Vector3().setFromMatrixPosition(tip).applyMatrix4(sprays.matrixWorld);
  for(const renewal of [0,.05,.5,.75,1,0,1]){
    updateOverworld(land,0,{renewal});
    sprays.updateWorldMatrix(true,false);sprays.getMatrixAt(0,tip);
    assert.ok(new THREE.Vector3().setFromMatrixPosition(tip).applyMatrix4(sprays.matrixWorld).distanceTo(origin)<1e-6);
    const expected=mature.clone().multiplyScalar(THREE.MathUtils.smoothstep(renewal,0,1));
    assert.ok(new THREE.Vector3().fromBufferAttribute(point,17).distanceTo(expected)<1e-6);
  }
});
