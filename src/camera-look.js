// Angles are in radians. Keep the live and saved limits identical so that
// reloading a game while looking straight up or down preserves the view.
export const limitPitch=value=>Math.max(-1.25,Math.min(1.48,value));
export const wrapYaw=value=>Math.abs(value)<=Math.PI?value:Math.atan2(Math.sin(value),Math.cos(value));

// Travel along the short arc, even after many complete turns. Story cameras
// also need a speed limit when a moving target passes directly overhead.
export function turnTowards(yaw,pitch,targetYaw,targetPitch,dt){
  const dx=wrapYaw(targetYaw-yaw),dy=targetPitch-pitch;
  const distance=Math.hypot(dx,dy),seconds=Math.min(.05,Math.max(0,dt));
  const done=distance<.0001;
  const factor=done?1:Math.min(1-Math.exp(-7*seconds),2.6*seconds/distance);
  return {yaw:yaw+dx*factor,pitch:pitch+dy*factor,done};
}

// A cursor warp is typically a single very large relative sample. A stalled
// frame can also collect many reasonable samples before the next render.
// Distances in mouse counts or CSS pixels in drag mode. Limit the vector
// length, so diagonal movement gets the same cap as a horizontal sweep.
const MAX_SAMPLE=240;
const MAX_FRAME=76;
const MAX_PER_SECOND=3600;
const LOCK_SETTLE_MS=85;
const MAX_LOCK_SAMPLE=48;

export class LookInput {
  constructor(){this.reset();}

  reset(now=0){
    this.dx=0;this.dy=0;
    this.drag=null;
    this.since=now;
    this.firstLocked=true;
  }

  beginDrag(event){
    if(this.drag||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return false;
    this.drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    return true;
  }

  endDrag(id){
    if(this.drag?.id===id)this.drag=null;
  }

  move(event,locked){
    if(locked){
      if(event.pointerType&&event.pointerType!=='mouse')return;
    }else if(!this.drag||event.pointerId!==this.drag.id)return;

    // A coalesced list already includes the parent event's displacement.
    const samples=event.getCoalescedEvents?.();
    if(samples?.length){
      for(const sample of samples)this.sample(sample,locked);
    }else this.sample(event,locked);
  }

  sample(event,locked){
    if(event.timeStamp<this.since)return;
    let dx,dy;
    if(locked){
      dx=event.movementX;dy=event.movementY;
    }else{
      const x=event.clientX,y=event.clientY;
      if(!Number.isFinite(x)||!Number.isFinite(y))return;
      dx=x-this.drag.x;dy=y-this.drag.y;
      // Rebase even after a rejected jump so the next small drag works.
      this.drag.x=x;this.drag.y=y;
    }
    const distance=Math.hypot(dx,dy);
    if(!Number.isFinite(distance)||!distance)return;
    const settling=locked&&(this.firstLocked||event.timeStamp-this.since<LOCK_SETTLE_MS);
    if(locked)this.firstLocked=false;
    if(distance>(settling?MAX_LOCK_SAMPLE:MAX_SAMPLE))return;
    this.dx+=dx;this.dy+=dy;
  }

  // Consume once per frame. Discard excess motion rather than replaying it
  // after the mouse has stopped. Small movements stay exactly one-to-one.
  take(seconds,focused=false){
    const x=this.dx,y=this.dy;
    this.dx=0;this.dy=0;
    const distance=Math.hypot(x,y);
    if(!distance||!Number.isFinite(seconds)||seconds<=0)return null;
    const budget=Math.min(MAX_FRAME,MAX_PER_SECOND*seconds);
    const gain=(focused ? .0012 : .0021)*Math.min(1,budget/distance);
    return {yaw:-x*gain,pitch:-y*gain};
  }
}
