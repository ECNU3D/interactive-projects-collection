// Adapter boundary. One local player today. Future server must authorize shared events.
export const MAX_ROOM_SIZE=100
export class SoloRoom {
  capacity=1
  subscribers=new Set()
  async join({side,seed}) { this.session={side,seed,slot:0};return this.session }
  onEvent(callback){ this.subscribers.add(callback);return ()=>this.subscribers.delete(callback) }
  publishPose(pose){this.last=pose}
  async request(action){const event={...action,accepted:true};for(const f of this.subscribers) f(event);return event}
  leave(){this.session=null;this.last=null}
}
export function openRoom(){return new SoloRoom()}
