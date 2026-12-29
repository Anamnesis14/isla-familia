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
  const cache=new Map<string,HTMLCanvasElement>();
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
      while(!animated && index<items.length){
        const {pet,canvas}=items[index];
        const image=cache.get(pet.id);
        if(!image)break;
        canvas.getContext('2d')?.drawImage(image,0,0);
        canvas.classList.add('painted');
        index++;
      }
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
          light.groundColor.set(.64,.55,.69);light.intensity=1.08;
          const camera=new FreeCamera('portrait',new Vector3(0,.95,3),world);
          camera.minZ=.05;
          world.activeCamera=camera;
        }
        const model=buildPetModel(world,pet);
        const parts=model.root.getChildMeshes();
        model.flap(0);
        const {min,max}=model.root.getHierarchyBoundingVectors(true,mesh=>!mesh.name.endsWith(' motes'));
        const center=min.add(max).scale(.5);
        const span=Math.max(max.x-min.x,max.y-min.y,max.z-min.z,.8);
        const camera=world.activeCamera as FreeCamera;
        const wings=pet.species==='owl'||pet.species==='horse'||pet.species==='deer';
        camera.position.set(0,center.y+span*(wings?.13:.19),span*(wings?1.23:1.38));
        camera.setTarget(center);
        const ctx=canvas.getContext('2d')!;
        let last=-100;
        const started=performance.now();
        const profile=pet.species==='koi'?.76:pet.species==='horse'?.35:
          pet.species==='fox'?.04:pet.species==='dragon'||pet.species==='kirin'?.57:.24;
        let pointer=-1,prevX=0,rotation=profile,manual=false;
        const motion=animated&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
        function paint(now:number){
          if(!canvas.isConnected)return;
          if(now-last>=50){
            const elapsed=motion?Math.max(0,now-started)*.001:0;
            model.flap(elapsed,motion ? Math.min(.12,(now-last)/1000)*1.1 : 0,motion?1.1:0,true);
            last=now;
            model.root.rotation.y=manual?rotation:profile+(wings?.29:.49)*Math.sin(elapsed);
            world.render();
            // Shader compilation can span frames on mobile. Do not cache an empty frame.
            if(!parts.every(part=>part.isReady(true))){
              if(now-started>8000){model.root.dispose();frame=requestAnimationFrame(next);return;}
              last=-100;frame=requestAnimationFrame(paint);return;
            }
            ctx.clearRect(0,0,canvas.width,canvas.height);
            ctx.drawImage(stage,0,0,canvas.width,canvas.height);
            canvas.classList.add('painted');
          }
          if(motion)frame=requestAnimationFrame(paint);
          else if(!animated){
            cache.set(pet.id,canvas);
            model.root.dispose();
            if(index<items.length)frame=requestAnimationFrame(next);
          }
        }
        if(animated){
          canvas.style.touchAction='none';
          canvas.onpointerdown=e=>{
            pointer=e.pointerId;
            canvas.setPointerCapture(pointer);
            prevX=e.clientX;
            rotation=model.root.rotation.y;manual=true;
          };
          canvas.onpointermove=e=>{
            if(e.pointerId!==pointer)return;
            rotation+=(e.clientX-prevX)*.026;prevX=e.clientX;
            if(!motion){cancelAnimationFrame(frame);last=-100;frame=requestAnimationFrame(paint);}
          };
          canvas.onlostpointercapture=()=>{pointer=-1;};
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
  return {draw,stop,dispose(){stop();engine?.dispose();engine=undefined;cache.clear();failed=false;}};
}
