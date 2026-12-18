// Both modes use the same attack phase: 1 at wind-up, 0 after recovery.
export const contactPhase=.70;
export const punchTime=p=>p.super?.38:.42;
export const runFactor=p=>p.super?1.50:1;
export const dashFactor=p=>p.super?1.30:1;
export const armorRecovery=4;
export const hitPause={punch:.075,dash:.087,heavy:.112,ram:.125,guard:.054,knock:.053,smash:.096,deflect:0};

// Measure hit stop in seconds, independently of the render rate. Simultaneous
// hits share the longest pause, and only the part past it advances the game.
export function impactClock(){
  let left=0;
  return {
    get frozen(){return left>0},
    reset(){left=0},
    hit(kind){left=Math.max(left,hitPause[kind])},
    consume(dt){
      const stopped=Math.min(left,dt);
      left-=stopped;
      return dt-stopped;
    }
  };
}
