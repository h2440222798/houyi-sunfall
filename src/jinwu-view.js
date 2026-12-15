import * as THREE from 'three';
import {buildDafeng,updateDafeng} from './boss-view.js';
import {WARNING_PALETTES} from './warnings.js';

export function buildJinwuView(){
  const view=buildDafeng(WARNING_PALETTES.jinwu);view.root.name='three-legged-jinwu';
  const light=new THREE.PointLight('#ffc45f',2,11,2);light.position.set(0,1,1);view.actor.add(light);view.fireLight=light;
  return view;
}

export function updateJinwuView(view,boss,time){
  updateDafeng(view,boss,time);view.weak.material.color.setRGB(3.75,1.65,.26);view.fireLight.intensity=boss.phase==='defeated'?0:2+Math.sin(time*3)*.35;
}

export function disposeJinwuView(view){
  view.root.removeFromParent();const geometry=new Set(),materials=new Set();view.root.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material);});for(const item of geometry)item.dispose();for(const item of materials)item.dispose();
}
