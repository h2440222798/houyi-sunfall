import test from 'node:test';
import assert from 'node:assert/strict';
import {LookInput,limitPitch,turnTowards,wrapYaw} from '../src/camera-look.js';
import {Campaign} from '../src/campaign.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} vs ${y}`);
const move=(movementX,movementY=0,timeStamp=500)=>({movementX,movementY,timeStamp,pointerType:'mouse'});
const drag=(clientX,clientY,pointerId=8)=>({clientX,clientY,pointerId,timeStamp:500});
const frame=1/60;

test('first-person motion preserves small deltas, focus gain and polling-rate independence',()=>{
  for(const count of [1,2,4,16,32]){
    const look=new LookInput();
    for(let i=0;i<count;i++)look.move(move(32/count,-16/count),true);
    const normal=look.take(frame);
    near(normal.yaw,-.0021*32);near(normal.pitch,.0021*16);
    look.move(move(32,-16),true);
    const focused=look.take(frame,true);
    near(focused.yaw,-.0012*32);near(focused.pitch,.0012*16);
    assert.equal(look.take(frame),null);
  }
});

test('lock, resize and focus changes flush stale motion and suppress cursor warps',()=>{
  const look=new LookInput();
  look.move(move(-10),true);
  look.reset(510);
  look.move(move(17,3,505),true);
  look.move(move(0,0,516),true);
  look.move(move(96,6,521),true);
  look.move(move(86,-5,559),true);
  look.move(move(1440,820,777),true);
  look.move(move(Infinity,1,780),true);
  look.move(move(1,NaN,781),true);
  assert.equal(look.take(frame),null);
  look.move(move(4,-6,800),true);
  near(look.take(frame).yaw,-.0084);
});

test('coalesced pointer samples filter a single bad packet without counting the parent twice',()=>{
  const look=new LookInput();
  const parts=[move(6,-2),move(1330,1105),move(13,4)];
  look.move({...move(1349,1107),getCoalescedEvents:()=>parts},true);
  const delta=look.take(frame);
  near(delta.yaw,-19*.0021);near(delta.pitch,-2*.0021);
  look.move({...move(4,8),getCoalescedEvents:()=>[]},true);
  near(look.take(frame).pitch,-8*.0021);
});

test('fast diagonal bursts keep their direction, stop immediately and never skip across the screen',()=>{
  for(const dt of [1/240,1/144,1/60,1/30,1/10,1]){
    const look=new LookInput();
    for(let i=0;i<120;i++)look.move(move(3,-4),true);
    const d=look.take(dt);
    near(d.pitch/d.yaw,-4/3);
    const magnitude=Math.hypot(d.yaw,d.pitch);
    assert.ok(magnitude>0&&magnitude<Math.PI/18&&magnitude/dt<8);
    assert.equal(look.take(dt),null);
  }
});

test('drag tracks just its captured pointer, rebases rejected jumps and ends cleanly',()=>{
  const look=new LookInput();
  assert.equal(look.beginDrag(drag(100,110)),true);
  assert.equal(look.beginDrag(drag(111,112,9)),false);
  look.move(drag(200,220,9),false);look.endDrag(9);
  look.move(drag(760,392),false);
  assert.equal(look.take(frame),null);
  look.move(drag(745,402),false);look.endDrag(8);
  look.move(drag(775,440),false);
  const d=look.take(frame);near(d.yaw,15*.0021);near(d.pitch,-10*.0021);
  look.beginDrag(drag(143,150));look.reset(480);
  look.move(drag(144,151),false);
  assert.equal(look.take(frame),null);
});

test('story camera takes the shortest path across the seam and after many prior turns',()=>{
  for(const initial of [2*Math.PI*120+.05,-2*Math.PI*40-.3,Math.PI-.01]){
    const target=initial<4&&initial>0?-Math.PI+.01:0;
    let yaw=initial,pitch=-1.2,travel=0;
    for(let i=0;i<240;i++){
      const next=turnTowards(yaw,pitch,target,1.42,frame);
      assert.ok(Math.hypot(next.yaw-yaw,next.pitch-pitch)<=2.6*frame+1e-8);
      travel+=Math.abs(next.yaw-yaw);
      yaw=next.yaw;pitch=next.pitch;
    }
    near(travel,Math.abs(wrapYaw(target-initial)));
    near(wrapYaw(yaw-target),0);near(pitch,1.42);
  }
});

test('saves remember high and low pitch and discard only whole yaw revolutions',()=>{
  for(const pitch of [-1.25,1.48]){
    const original=new Campaign({version:1,yaw:314*Math.PI+.72,pitch});
    near(original.yaw,.72);near(original.pitch,pitch);
    original.checkpoint({x:10,z:-12},-104*Math.PI+.6,pitch);
    const saved=original.serialize();near(saved.yaw,.6);
    near(new Campaign(saved).pitch,pitch);
  }
  near(limitPitch(-99),-1.25);near(limitPitch(99),1.48);
});
