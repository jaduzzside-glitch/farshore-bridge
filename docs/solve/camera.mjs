// Adapted from swift502/Sketchbook, CameraOperator.ts (camera.LICENSE).
// No input manager, physics engine or global event handlers.
export function camera(T,view,{radius=100,yaw=35,pitch=26}={}){
 if(!view?.isCamera||![radius,yaw,pitch].every(Number.isFinite)||radius<=0)throw Error('Invalid camera')
 let distance=radius,goal=radius
 const offset=new T.Vector3()
 function rotate(dx,dy){
   if(![dx,dy].every(Number.isFinite))throw Error('Expected degrees')
   yaw=(yaw+dx)%360
   pitch=T.MathUtils.clamp(pitch+dy,-85,85)
 }
 rotate(0,0)
 return {rotate,zoom(value){
    if(!Number.isFinite(value)||value<=0)throw Error('Expected positive distance')
    goal=value
 },update(target,dt){
    if(!target?.isVector3||!Number.isFinite(dt)||dt<0)throw Error('Expected Vector3 and elapsed seconds')
    distance=T.MathUtils.lerp(distance,goal,1-Math.pow(.9,dt*60))
    const t=yaw*Math.PI/180,p=pitch*Math.PI/180
    offset.set(Math.sin(t)*Math.cos(p),Math.sin(p),Math.cos(t)*Math.cos(p))
    view.position.copy(target).addScaledVector(offset,distance)
    view.lookAt(target)
 }}
}
