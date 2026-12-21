import { MeshBuilder, StandardMaterial, Color3, type Scene, type Mesh } from '@babylonjs/core';
import { GUIDE } from './bayanihan-guide-state';

export function fieldSkills(scene:Scene,player:Mesh) {
  const key='isla-familia:alitaptap-v1';
  let caught=false,following=false,guard=0,dash=0,recharge=0,time=0,land=false;
  try { caught=localStorage.getItem(key)==='caught'; } catch {}
  const light=MeshBuilder.CreateSphere('Alitaptap',{diameter:.36,segments:8},scene);
  const gold=new StandardMaterial('firefly gold',scene);
  gold.emissiveColor=new Color3(1,.76,.16);
  light.material=gold;
  light.isPickable=false;
  const pearl=new StandardMaterial('firefly pearl',scene);
  pearl.emissiveColor=new Color3(.44,.85,.8);
  const wings=[-1,1].map(side=>{
    const wing=MeshBuilder.CreateSphere('firefly wing',{diameterX:.32,diameterY:.12,diameterZ:.19,segments:6},scene);
    wing.material=pearl;wing.parent=light;wing.position.set(side*.23,.12,0);wing.isPickable=false;
    return wing;
  });
  return {
    get guarding(){return guard>0;},
    get dashing(){return dash>0;},
    get caught(){return caught;},
    get following(){return following;},
    get ready(){return land;},
    get cooldown(){return recharge;},
    guard(){if(land)guard=3;},
    dash(){if(land&&!recharge){dash=.24;recharge=2;}},
    recall(){following=false;},
    summon(){following=caught;},
    catch(){
      if(!land||caught||Math.hypot(player.position.x-GUIDE.x,player.position.z-GUIDE.z)>5)return false;
      caught=following=true;
      try {localStorage.setItem(key,'caught');} catch {}
      return true;
    },
    update(dt:number,allowed:boolean){
      time+=dt;land=allowed;
      dash=land?Math.max(0,dash-dt):0;
      guard=Math.max(0,guard-dt);
      recharge=Math.max(0,recharge-dt);
      const visible=land&&(!caught||following);
      if(light.isEnabled()!==visible)light.setEnabled(visible);
      if(!visible)return;
      const p=player.position;
      light.position.set(following?p.x+.85:GUIDE.x+1.2,(following?p.y:0)+1.4+.16*Math.sin(time*3),following?p.z+.4:GUIDE.z);
      wings[0].rotation.z=-(wings[1].rotation.z=.65*Math.sin(time*27));
    }
  };
}
