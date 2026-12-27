import { TransformNode } from '@babylonjs/core';
import type { Attachment, CharacterLook } from './character-look';
import { Craft } from './village-craft';
import { classes } from './hero-styles';

// Back-mounted equipment follows the same normalized local bounds as hats and capes.
export function heroGear(parent:TransformNode,look:CharacterLook,low:number,high:number):Attachment|null {
  const [,id,style]=look.archetype.split('-');
  if(!look.archetype.startsWith('hero-')||!classes.some(c=>c[0]===id))return null;
  const h=high-low, root=new TransformNode('Hero equipment',parent.getScene());
  root.parent=parent;root.scaling.setAll(h);root.position.y=low;
  const c=new Craft(),gold=['#f8cf72','#ff996d','#a5e9ff'][+style],steel='#d9edff',dark='#3a2840';
  const z=-.185;
  function rod(color:string,x:number,y:number,u:number,v:number,d:number){
    c.pole(color,{x,y,z},{x:u,y:v,z},d);
  }
  function jewel(x:number,y:number,r:number){
    c.oval(gold,x,y,z,r,r*1.24,r);
    c.oval(look.eyes,x,y,z-r*.4,r*.64,r*.81,r*.44);
  }
  if(id==='archer'){
    const pts=[[-.27,.29],[-.08,.28],[.15,.46],[.28,.7],[.25,.9]];
    for(let i=1;i<pts.length;i++)rod(gold,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],.034);
    rod(steel,-.27,.29,.25,.9,.008);
    for(let i=0;i<3;i++)rod(dark,-.12+i*.04,.39,.11+i*.04,.85,.014);
  }else if(id==='wizard'||id==='king'){
    rod(dark,-.21,.19,.26,.89,.044);
    rod(gold,.18,.77,.27,.91,.054);
    jewel(.28,.93,id==='king'?.104:.143);
    if(id==='king'){
      c.round(gold,0,1,.0,.287,.064,.277);
      for(let i=0;i<7;i++)c.round(gold,.12*Math.sin(i*6.283/7),1.055,.12*Math.cos(i*6.283/7),.076,.112,.076,true);
    }
  }else if(id==='brawler'){
    for(const s of [-1,1]){
      const x=s*.148;
      c.oval(look.top,x,.49,z,.205,.224,.183);
      c.round(gold,x,.38,z,.153,.072);
      for(let i=-1;i<=1;i++)c.oval(gold,x+i*.054,.525,z-.077,.049);
    }
  }else{
    for(const s of id==='ninja'?[-1,1]:[1]){
      const w=id==='sword'?.083:.045;
      rod(steel,-s*.237,.226,s*.146,.687,w);
      rod(dark,s*.146,.687,s*.259,.821,.038);
      rod(gold,s*.059,.76,s*.233,.614,.034);
      jewel(s*.26,.825,.057);
    }
  }
  const gear=c.finish(root,'Class insignia');
  // Attachment cleanup owns its material. Never dispose the shared village paint.
  if(gear.material)gear.material=gear.material.clone('Hero enamel');
  return {root,kind:'none',animate:()=>{}};
}
