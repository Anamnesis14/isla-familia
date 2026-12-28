import { Color3, StandardMaterial, TransformNode, type Scene } from '@babylonjs/core';
import { Part } from './sculpt';
import type { Point } from './expansion-layout';

// The foot of each lantern stands beside a public path, away from doors and NPC offers.
const places = [
  ['bayanihan','Bayanihan shelter', 6.8,70.6,'#ee6551'],
  ['farm','Windmill',4.7,237,'#e6a33b'],
  ['fishing','Lighthouse road',199,128,'#29c1cf'],
  ['market','Palengke plaza',188,-111,'#e26fa2'],
  ['forest','Balete lake',104,-192,'#6ddf9a'],
  ['festival','Fiesta midway',-200,-111,'#bf8beb'],
  ['fighting','Bamboo trail',-154,116,'#ff8c49'],
] as const;
const key='isla-familia:parol-trail-v1';
const gold='#ffc85d', paper='#fff1bd', wood='#733f33';

function lantern(accent:string) {
  const art=new Part();
  // Ten folded panels radiate from a raised central jewel. Close both faces
  // so the star reads from either approach to a village.
  const rim=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5,r=i%2?.345:.724;
    return [Math.sin(a)*r,Math.cos(a)*r,0];
  });
  for(let i=0;i<10;i++){
    const a=rim[i],b=rim[(i+1)%10];
    for(const side of [-1,1]){
      const start=art.p.length/3;
      art.p.push(0,0,.206*side,...a,...b);
      const c=Color3.FromHexString(i%2?accent:paper);
      for(const t of [1,.87,.79])art.c.push(c.r*t,c.g*t,c.b*t,1);
      art.indices.push(start,start+1,start+2);
      art.sweep(gold,[[0,0,.205*side,.018],[...a,.011]],1,5);
    }
    art.sweep(wood,[[...a,.025],[...b,.025]],1,6);
  }
  for(const side of [-1,1]){
    art.oval(gold,0,0,.205*side,.158,.158,.037,0,10);
    art.oval(accent,0,0,.236*side,.115,.115,.03,0,10);
    art.oval(paper,0,0,.259*side,.067,.067,.019,0,8);
    for(let j=0;j<3;j++){
      const x=side*(.41+.06*j);
      art.sweep(j===1?paper:accent,[[side*.414,-.549,0,.022],[x,-.674,.011,.048],
        [x-.041,-.865,-.03,.021],[x+.03,-.98+.06*j,.02,.004]],.36,5);
    }
  }
  art.sweep(wood,[[0,.71,0,.017],[0,.97,0,.017]]);
  return art;
}

function bamboo() {
  const art=new Part();
  art.shape(wood,[[0,.14,.14],[.18,.145,.145],[.27,.082,.082],[3.48,.067,.067],[3.52,0,0]],10,0,-.94);
  for(const h of [.28,.82,1.4,2.01,2.64,3.19,3.41])
    art.shape('#e4a357',[[h,.088,.088],[h+.04,.088,.088]],10,0,-.94);
  art.sweep(wood,[[-1.15,3.34,0,.056],[.24,3.34,0,.056]],1);
  art.sweep('#c37c47',[[-.93,2.64,0,.048],[-.81,3.14,0,.061],[-.22,3.34,0,.04]],1);
  for(const s of [-1,1])art.oval(gold,s*.67-.45,3.34,0,.065,.071,.066);
  return art;
}

export function createParolTrail(scene:Scene,player:Point,note:(message:string)=>void,celebrate:()=>void) {
  const found=new Set<string>();
  try{
    const ids:unknown=JSON.parse(localStorage.getItem(key)??'[]');
    if(Array.isArray(ids))for(const [id] of places)if(ids.includes(id))found.add(id);
  }catch{ /* A fresh trail is still playable with storage disabled. */ }
  const frame=new StandardMaterial('Split bamboo',scene);
  frame.specularColor=Color3.Black();
  const dim=new StandardMaterial('Capiz paper',scene);
  dim.backFaceCulling=false;
  dim.emissiveColor.set(.11,.055,.026);
  const lit=new StandardMaterial('Lighted parols',scene);
  lit.backFaceCulling=false;
  lit.disableLighting=true;
  lit.emissiveColor.set(1,.94,.73);
  const pole=bamboo();
  const garland=new TransformNode('Bayanihan festival lights',scene);
  garland.position.set(0,4.22,49.13);
  const nodes=places.map(([id,label,x,z,accent],i)=>{
    const root=new TransformNode('Parol at '+label,scene);
    root.position.set(x,.11,z);
    pole.finish('Bamboo lantern stand',root,frame);
    const star=lantern(accent).finish(label+' star',root,found.has(id)?lit:dim);
    star.position.y=2.37;
    // Share vertex buffers, but keep the prize visible when its distant source is culled.
    const prize=star.clone('Gateway light '+id,garland)!;
    prize.material=lit;
    prize.position.set((i-3)*1.14,.12+.068*(i-3)**2,0);
    prize.scaling.setAll(.58);
    prize.setEnabled(found.has(id));
    return {id,x,z,name:label+' parol',root,star,prize,done:()=>found.has(id)};
  });
  const cord=new Part();
  const points=nodes.map(n=>[n.prize.position.x,n.prize.position.y+.55,0,.025]);
  cord.sweep(wood,[[-5.5,1.49,0,.025],...points,[5.5,1.49,0,.025]],1,6);
  cord.finish('Gateway lantern cord',garland,frame);
  let time=0;
  function light(n:typeof nodes[number]) {
    if(n.done()||Math.hypot(player.x-n.x,player.z-n.z)>3.5)return;
    found.add(n.id);
    n.star.material=lit;
    n.prize.setEnabled(true);
    try { localStorage.setItem(key,JSON.stringify([...found])); } catch { /* session only */ }
    celebrate();
    note(found.size===nodes.length?'All seven parols are lit! Visit the Bayanihan arch.':
      n.name+' lit · '+found.size+' / '+nodes.length);
  }
  return {
    destinations:nodes,
    offers(offer:(title:string,caption:string,action:()=>void,priority:number)=>void){
      for(const n of nodes)if(!n.done()&&Math.hypot(player.x-n.x,player.z-n.z)<3.35)
        offer('Light',n.name,()=>light(n),2);
    },
    update(dt:number){
      time+=dt;
      garland.setEnabled(!!found.size && Math.abs(player.x)<78 && Math.abs(player.z-49)<78);
      for(const n of nodes){
        const near=Math.abs(n.x-player.x)<64 && Math.abs(n.z-player.z)<64;
        if(near!==n.root.isEnabled())n.root.setEnabled(near);
        if(near)n.star.rotation.y=.26*Math.sin(1.44*time+n.x);
      }
      const glow=.94+.06*Math.sin(time*3.7);
      lit.emissiveColor.set(glow,.93*glow,.69*glow);
    }
  };
}
