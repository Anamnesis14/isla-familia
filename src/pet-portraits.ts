import { Engine, Scene, FreeCamera, Vector3, HemisphericLight, Color4 } from '@babylonjs/core';
import { buildPetModel } from './field-skills';
import type { PetDef } from './pet-catalog';

// One small offscreen stage for the entire journal. Cards retain only a flat snapshot.
export function portraits() {
  const stage=document.createElement('canvas');
  stage.width=stage.height=256;
  let engine:Engine|undefined;
  let scene:Scene|undefined;
  let failed=false;
  let frame=0;
  function stop(){
    cancelAnimationFrame(frame);
    scene?.dispose();
    scene=undefined;
  }
  function draw(items:{pet:PetDef;canvas:HTMLCanvasElement}[],animated=false){
    stop();
    let index=0;
    function next(){
      const item=items[index++];
      if(!item || failed || !item.canvas.isConnected)return;
      const {canvas,pet}=item;
      try{
        engine??=new Engine(stage,true,{alpha:true});
        scene??=new Scene(engine);
        const world=scene;
        if(!world.activeCamera){
          world.clearColor=new Color4(0,0,0,0);
          const light=new HemisphericLight('studio',new Vector3(-.4,1,.75),world);
          light.intensity=1.24;
          const camera=new FreeCamera('portrait',new Vector3(0,.95,3),world);
          camera.minZ=.05;
          world.activeCamera=camera;
        }
        const model=buildPetModel(world,pet);
        model.flap(0);
        const {min,max}=model.root.getHierarchyBoundingVectors(true);
        const center=min.add(max).scale(.5);
        const span=Math.max(max.x-min.x,max.y-min.y,max.z-min.z,.8);
        const camera=world.activeCamera as FreeCamera;
        camera.position.set(0,center.y+span*.23,span*1.58);
        camera.setTarget(center);
        const ctx=canvas.getContext('2d')!;
        let last=-100;
        const motion=animated&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
        function paint(now:number){
          if(!canvas.isConnected)return;
          if(now-last>=50){
            last=now;
            model.flap(now/1000);
            model.root.rotation.y=.23+.43*Math.sin(now*.001);
            world.render();
            ctx.clearRect(0,0,canvas.width,canvas.height);
            ctx.drawImage(stage,0,0,canvas.width,canvas.height);
            canvas.classList.add('painted');
          }
          if(motion)frame=requestAnimationFrame(paint);
          else {
            model.root.dispose();
            if(index<items.length)frame=requestAnimationFrame(next);
          }
        }
        paint(0);
      }catch(error){
        failed=true;
        stop();
        console.warn('Pet portraits unavailable',error);
      }
    }
    frame=requestAnimationFrame(next);
  }
  return {draw,stop,dispose(){stop();engine?.dispose();engine=undefined;failed=false;}};
}
